import type { AbilityKey } from '@/lib/dnd-helpers';
import { getLogger } from '@/lib/logger';

const logger = getLogger('resolver.abilities');

/** The standard ability-score ceiling (2024 PHB): no score can exceed 20 unless a feature says otherwise. */
export const STANDARD_ABILITY_MAX = 20;
import type { AbilityScores } from '@/types/database';
import type { GrantBundle, SourceTag } from '@/types/sources';
import type { ChoiceKey, ChoiceDecision } from '@/types/choices';
import type { ResolvedAbility } from '@/types/resolved';

import { collectGrantsByType } from '@/lib/resolver/helpers';

export function resolveAbilities(
  baseAbilities: AbilityScores,
  bundles: readonly GrantBundle[],
  choices: Readonly<Record<ChoiceKey, ChoiceDecision>>
): Readonly<Record<AbilityKey, ResolvedAbility>> {
  const keys: readonly AbilityKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

  // Accumulate bonuses per ability
  const bonusList: Record<
    AbilityKey,
    { readonly value: number; readonly source: SourceTag; readonly maxScore?: number }[]
  > = {
    str: [],
    dex: [],
    con: [],
    int: [],
    wis: [],
    cha: [],
  };

  // Direct ability-bonus grants
  for (const { grant, source } of collectGrantsByType(bundles, 'ability-bonus')) {
    bonusList[grant.ability].push({ value: grant.bonus, source, maxScore: grant.maxScore });
  }

  // Ability-choice grants — look up the decision in choices
  for (const { grant, source } of collectGrantsByType(bundles, 'ability-choice')) {
    const decision = choices[grant.key];
    if (decision?.type === 'ability-choice') {
      for (const ability of decision.abilities) {
        bonusList[ability].push({ value: grant.bonus, source });
      }
    }
  }

  // ASI grants — look up the allocation decision in choices
  for (const { grant, source } of collectGrantsByType(bundles, 'asi')) {
    const decision = choices[grant.key];
    if (decision?.type === 'asi') {
      const totalAllocated = Object.values(decision.allocation).reduce((sum, v) => sum + (v ?? 0), 0);
      if (totalAllocated > grant.points) {
        logger.warn(`ASI grant "${grant.key}" over-allocated (${totalAllocated}/${grant.points}) — skipping`);
        continue;
      }
      if (grant.from != null) {
        const hasOutOfPool = Object.keys(decision.allocation).some(
          (k) => (decision.allocation[k as AbilityKey] ?? 0) > 0 && !grant.from!.includes(k as AbilityKey)
        );
        if (hasOutOfPool) {
          logger.warn(`ASI grant "${grant.key}" has out-of-pool allocation — skipping`);
          continue;
        }
      }
      for (const [ability, value] of Object.entries(decision.allocation)) {
        if (value !== undefined && value > 0) {
          bonusList[ability as AbilityKey].push({ value, source });
        }
      }
    }
  }

  const result = {} as Record<AbilityKey, ResolvedAbility>;
  for (const key of keys) {
    const base = baseAbilities[key];
    const bonuses = bonusList[key];
    const total = applyBonusesWithCaps(base, bonuses);
    result[key] = {
      base,
      bonuses,
      total,
      modifier: Math.floor((total - 10) / 2),
    };
  }
  return result;
}

/**
 * The part of a resolved score that counts toward the standard 20 maximum: base plus every
 * bonus without a raised ceiling, capped at 20. ASI pickers compare against this, so a
 * capstone like Primal Champion (+4, max 25) does not block a legal ASI allocation.
 */
export function standardAbilityTotal(ability: ResolvedAbility): number {
  const sum = ability.bonuses.filter((b) => b.maxScore === undefined).reduce((acc, b) => acc + b.value, 0);
  return Math.min(ability.base + sum, STANDARD_ABILITY_MAX);
}

/**
 * Applies ability bonuses in ascending order of their ceiling. Standard bonuses
 * (no `maxScore`) are summed and capped at 20 first; each raised-ceiling bonus
 * (e.g. Primal Champion, +4 to a maximum of 25) is then added and capped at its
 * own ceiling. A raised-ceiling bonus never lowers a score that is already higher.
 */
function applyBonusesWithCaps(
  base: number,
  bonuses: readonly { readonly value: number; readonly maxScore?: number }[]
): number {
  const standardSum = bonuses.filter((b) => b.maxScore === undefined).reduce((sum, b) => sum + b.value, 0);
  let total = Math.min(base + standardSum, STANDARD_ABILITY_MAX);
  const raised = bonuses
    .filter((b): b is { readonly value: number; readonly maxScore: number } => b.maxScore !== undefined)
    .sort((a, b) => a.maxScore - b.maxScore);
  for (const { value, maxScore } of raised) {
    total = Math.max(total, Math.min(total + value, maxScore));
  }
  return total;
}

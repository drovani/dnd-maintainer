import type { AbilityKey, ArmorProficiencyId, FeatId } from '@/lib/dnd-helpers';
import { FEAT_SOURCES } from '@/lib/sources/feats';
import type { ResolvedCharacter } from '@/types/resolved';
import type { FeatPrerequisite, GrantBundle } from '@/types/sources';

/** What a character has that feat prerequisites can ask about. */
export interface FeatPrerequisiteContext {
  /** Character level at which the feat is taken. */
  readonly level: number;
  readonly abilities: Readonly<Record<AbilityKey, { readonly total: number }>>;
  readonly armorProficiencies: readonly { readonly value: ArmorProficiencyId }[];
  readonly hasSpellcasting: boolean;
}

/** Feats the character doesn't qualify for, each with the requirements it is missing. */
export type UnmetFeatPrerequisites = ReadonlyMap<FeatId, readonly FeatPrerequisite[]>;

export function featPrerequisiteContext(
  resolved: Pick<ResolvedCharacter, 'abilities' | 'armorProficiencies'>,
  bundles: readonly GrantBundle[],
  level: number
): FeatPrerequisiteContext {
  return {
    level,
    abilities: resolved.abilities,
    armorProficiencies: resolved.armorProficiencies,
    // The Spellcasting or Pact Magic feature comes from a class or subclass. Knowing spells another
    // way (e.g. Magic Initiate) doesn't count, so resolved.spellcasting can't be used here.
    hasSpellcasting: bundles.some((b) => b.grants.some((g) => g.type === 'spellcasting' && g.source === 'class')),
  };
}

function isMet(prerequisite: FeatPrerequisite, context: FeatPrerequisiteContext): boolean {
  switch (prerequisite.type) {
    case 'level-minimum':
      return context.level >= prerequisite.level;
    case 'ability-minimum':
      return prerequisite.anyOf.some((ability) => context.abilities[ability].total >= prerequisite.minimum);
    case 'armor-training':
      // The nonmetal variants are still training with that kind of armor
      return context.armorProficiencies.some(
        ({ value }) => value === prerequisite.armor || value === `${prerequisite.armor}-nonmetal`
      );
    case 'spellcasting':
      return context.hasSpellcasting;
  }
}

export function getUnmetFeatPrerequisites(context: FeatPrerequisiteContext): UnmetFeatPrerequisites {
  const out = new Map<FeatId, readonly FeatPrerequisite[]>();
  for (const feat of FEAT_SOURCES) {
    const unmet = feat.prerequisites.filter((p) => !isMet(p, context));
    if (unmet.length > 0) out.set(feat.id, unmet);
  }
  return out;
}

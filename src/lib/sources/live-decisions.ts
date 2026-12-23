import type { ChoiceDecision, ChoiceKey } from '@/types/choices';
import type { GrantBundle } from '@/types/sources';

/**
 * Decisions whose choice is still offered by the character's current grants.
 *
 * Saved decisions outlive the grant that asked for them: switching Magic Initiate from the
 * Cleric to the Druid list, or Acolyte to Sage, leaves the old spell picks stored. Those must
 * not count as "already picked" anywhere, so cross-choice checks read this instead of the raw
 * choices. A chosen feature-choice option's own grants are expanded into `bundles`, so their
 * keys are live; an unchosen option's are not.
 */
export function liveDecisions(
  choices: Readonly<Record<ChoiceKey, ChoiceDecision>>,
  bundles: readonly GrantBundle[]
): Readonly<Record<ChoiceKey, ChoiceDecision>> {
  const liveKeys = new Set<string>();
  for (const bundle of bundles) {
    for (const grant of bundle.grants) {
      if ('key' in grant) liveKeys.add(grant.key);
    }
  }
  const out: Record<ChoiceKey, ChoiceDecision> = {};
  for (const [key, decision] of Object.entries(choices) as [ChoiceKey, ChoiceDecision][]) {
    if (liveKeys.has(key)) out[key] = decision;
  }
  return out;
}

import type { FeatId } from '@/lib/dnd-helpers';
import { getFeatSource } from '@/lib/sources';
import type { ChoiceKey } from '@/types/choices';
import type { GrantBundle } from '@/types/sources';

/**
 * Feature ids the character gets from anything other than the feature-choice `choiceKey`.
 *
 * A feature-choice option whose feature is already on the character would add nothing, so it is
 * not available: the Magic Initiate list a background grants (Acolyte → Cleric), or the list
 * another copy of Magic Initiate already took. The choice's own pick is left out, so the
 * current option is not counted as taken by itself. With no key, every feature counts (for a
 * choice not on the character yet, e.g. one in the level-up dialog).
 */
export function featureIdsOutsideChoice(bundles: readonly GrantBundle[], choiceKey?: ChoiceKey): Set<string> {
  const out = new Set<string>();
  for (const bundle of bundles) {
    if (choiceKey && bundle.fromChoice === choiceKey) continue;
    for (const grant of bundle.grants) {
      if (grant.type === 'feature') out.add(grant.feature.id);
    }
  }
  return out;
}

/** The options whose feature is in `ownedFeatureIds` (see featureIdsOutsideChoice). */
export function takenFeatureOptionIds(
  options: readonly { readonly optionId: string; readonly featureId: string }[],
  ownedFeatureIds: ReadonlySet<string>
): ReadonlySet<string> {
  return new Set(options.filter((o) => ownedFeatureIds.has(o.featureId)).map((o) => o.optionId));
}

/**
 * Non-repeatable feats the character has from anything other than the feat-choice `choiceKey`.
 * A feat-choice can't pick these: a second copy would add nothing. The choice's own pick is left
 * out, so it isn't blocked by itself. Pass no key for a new choice (e.g. one in the level-up
 * dialog that isn't on the character yet).
 */
export function unavailableFeatsOutsideChoice(bundles: readonly GrantBundle[], choiceKey?: ChoiceKey): Set<FeatId> {
  const out = new Set<FeatId>();
  for (const bundle of bundles) {
    if (bundle.source.origin !== 'feat' || (choiceKey && bundle.fromChoice === choiceKey)) continue;
    if (!getFeatSource(bundle.source.id)?.repeatable) out.add(bundle.source.id);
  }
  return out;
}

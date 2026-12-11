import type { FeatId } from '@/lib/dnd-helpers';
import type { Grant } from '@/types/grants';
import { createChoiceKey, parseChoiceKey, type ChoiceKey } from '@/types/choices';

/**
 * Repeatable feats (Elemental Adept, Magic Initiate, Resilient…) need their own sub-choice keys
 * for each time they are taken, or the second copy would read the first copy's decisions.
 *
 * The first copy of a feat keeps the plain keys (`feature-choice:feat:resilient:0`), so data saved
 * before repeat support keeps working. Each later copy is keyed by the feat-choice that acquired it,
 * e.g. `feature-choice:feat:magic-initiate@human-0:0`. Copies are ordered by when they were
 * acquired (see collectBundles); tying the suffix to the acquiring choice rather than a running
 * count keeps a later copy's decisions attached to it when other later copies come or go.
 */
const INSTANCE_SEPARATOR = '@';

/** Instance id for an additional copy of `featId` acquired through the feat-choice `acquiringKey`. */
export function featInstanceId(featId: FeatId, acquiringKey: ChoiceKey): string {
  const { id, index } = parseChoiceKey(acquiringKey);
  return `${featId}${INSTANCE_SEPARATOR}${id}-${index}`;
}

/** The feat id behind a feat-origin choice key id (strips any instance suffix). */
export function baseFeatId(choiceKeyId: string): string {
  const at = choiceKeyId.indexOf(INSTANCE_SEPARATOR);
  return at === -1 ? choiceKeyId : choiceKeyId.slice(0, at);
}

function rekey(key: ChoiceKey, featId: FeatId, instanceId: string): ChoiceKey {
  const parsed = parseChoiceKey(key);
  if (parsed.origin !== 'feat' || parsed.id !== featId) return key;
  return createChoiceKey(parsed.category, 'feat', instanceId, parsed.index);
}

/**
 * Returns `grants` with every choice key that belongs to `featId` re-keyed to `instanceId`,
 * including keys inside feature-choice options. Grants without a key are returned unchanged.
 */
export function rekeyFeatGrants(grants: readonly Grant[], featId: FeatId, instanceId: string): readonly Grant[] {
  if (instanceId === featId) return grants;
  return grants.map((grant): Grant => {
    if (!('key' in grant)) return grant;
    if (grant.type === 'feature-choice') {
      const options = grant.options.map((option) => ({
        ...option,
        grants: rekeyFeatGrants(option.grants, featId, instanceId),
      })) as unknown as typeof grant.options; // same length as the non-empty source tuple
      return { ...grant, key: rekey(grant.key, featId, instanceId), options };
    }
    return { ...grant, key: rekey(grant.key, featId, instanceId) } as Grant;
  });
}

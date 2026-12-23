import {
  featureIdsOutsideChoice,
  takenFeatureOptionIds,
  unavailableFeatsOutsideChoice,
} from '@/lib/sources/choice-availability';
import { createChoiceKey } from '@/types/choices';
import type { GrantBundle } from '@/types/sources';
import { describe, expect, it } from 'vitest';

const miKey = createChoiceKey('feature-choice', 'feat', 'magic-initiate', 0);
const miOptions = [
  { optionId: 'cleric', featureId: 'feat-magic-initiate-cleric' },
  { optionId: 'druid', featureId: 'feat-magic-initiate-druid' },
  { optionId: 'wizard', featureId: 'feat-magic-initiate-wizard' },
];

describe('featureIdsOutsideChoice / takenFeatureOptionIds', () => {
  const bundles: readonly GrantBundle[] = [
    // Acolyte grants Magic Initiate (Cleric) outright
    {
      source: { origin: 'background', id: 'acolyte' },
      grants: [{ type: 'feature', feature: { id: 'feat-magic-initiate-cleric' } }],
    },
    // The feat's own pick
    {
      source: { origin: 'feat', id: 'magic-initiate' },
      grants: [{ type: 'feature', feature: { id: 'feat-magic-initiate-druid' } }],
      fromChoice: miKey,
    },
  ];

  it("blocks the background's list but not the choice's own pick", () => {
    const taken = takenFeatureOptionIds(miOptions, featureIdsOutsideChoice(bundles, miKey));
    expect([...taken]).toEqual(['cleric']);
  });

  it('counts every feature when no choice key is given', () => {
    const taken = takenFeatureOptionIds(miOptions, featureIdsOutsideChoice(bundles));
    expect([...taken].sort()).toEqual(['cleric', 'druid']);
  });
});

describe('unavailableFeatsOutsideChoice', () => {
  const pick = createChoiceKey('feat-choice', 'species', 'human', 0);
  const bundles: readonly GrantBundle[] = [
    { source: { origin: 'feat', id: 'savage-attacker' }, grants: [] },
    { source: { origin: 'feat', id: 'alert' }, grants: [], fromChoice: pick },
    { source: { origin: 'feat', id: 'magic-initiate' }, grants: [] },
  ];

  it("lists non-repeatable feats from elsewhere, not the choice's own pick or repeatable feats", () => {
    expect([...unavailableFeatsOutsideChoice(bundles, pick)]).toEqual(['savage-attacker']);
  });

  it('includes every non-repeatable feat when no choice key is given', () => {
    expect([...unavailableFeatsOutsideChoice(bundles)].sort()).toEqual(['alert', 'savage-attacker']);
  });
});

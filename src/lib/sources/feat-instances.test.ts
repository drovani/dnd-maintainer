import { baseFeatId, featInstanceId, rekeyFeatGrants } from '@/lib/sources/feat-instances';
import { getFeatSource } from '@/lib/sources';
import { createChoiceKey } from '@/types/choices';
import type { Grant } from '@/types/grants';
import { describe, expect, it } from 'vitest';

describe('featInstanceId / baseFeatId', () => {
  it('names a later copy after the feat-choice that acquired it', () => {
    expect(featInstanceId('resilient', createChoiceKey('feat-choice', 'class', 'fighter', 2))).toBe(
      'resilient@fighter-2'
    );
  });

  it.each([
    ['resilient@fighter-2', 'resilient'],
    ['resilient', 'resilient'],
    ['magic-initiate@human-0', 'magic-initiate'],
  ])('baseFeatId(%s) = %s', (id, expected) => {
    expect(baseFeatId(id)).toBe(expected);
  });
});

describe('rekeyFeatGrants', () => {
  it("re-keys the feat's own choice keys, including those inside feature-choice options", () => {
    const magicInitiate = getFeatSource('magic-initiate');
    if (!magicInitiate) throw new Error('magic-initiate missing');
    const rekeyed = rekeyFeatGrants(magicInitiate.grants, 'magic-initiate', 'magic-initiate@fighter-0');
    const choice = rekeyed[0];
    if (choice.type !== 'feature-choice') throw new Error('expected a feature-choice');
    expect(choice.key).toBe('feature-choice:feat:magic-initiate@fighter-0:0');
    const optionKeys = choice.options.flatMap((o) => o.grants.map((g) => ('key' in g ? g.key : null)));
    expect(optionKeys).toEqual([
      'spell-choice:feat:magic-initiate@fighter-0:0',
      'spell-choice:feat:magic-initiate@fighter-0:1',
      'spell-choice:feat:magic-initiate@fighter-0:2',
      'spell-choice:feat:magic-initiate@fighter-0:3',
      'spell-choice:feat:magic-initiate@fighter-0:4',
      'spell-choice:feat:magic-initiate@fighter-0:5',
    ]);
    // The source data itself is untouched
    expect(magicInitiate.grants[0].type === 'feature-choice' && magicInitiate.grants[0].key).toBe(
      'feature-choice:feat:magic-initiate:0'
    );
  });

  it('leaves grants without keys and keys of other origins alone', () => {
    const grants: Grant[] = [
      { type: 'feature', feature: { id: 'feat-x' } },
      {
        type: 'proficiency-choice',
        category: 'skill',
        key: createChoiceKey('skill-choice', 'class', 'fighter', 0),
        count: 1,
        from: null,
      },
    ];
    expect(rekeyFeatGrants(grants, 'skilled', 'skilled@human-0')).toEqual(grants);
  });

  it('returns the grants unchanged for the first copy', () => {
    const grants: Grant[] = [{ type: 'feature', feature: { id: 'feat-x' } }];
    expect(rekeyFeatGrants(grants, 'skilled', 'skilled')).toBe(grants);
  });
});

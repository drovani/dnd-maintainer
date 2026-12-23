import { describe, it, expect } from 'vitest';
import { isClaimedByBuilderStep } from '@/lib/character-builder/builder-choice-claims';
import type { PendingChoice } from '@/types/resolved';
import type { SourceTag } from '@/types/sources';

/** Minimal pending choice of the given type and origin; only type and origin matter here. */
function choice(type: PendingChoice['type'], origin: SourceTag['origin']): PendingChoice {
  return { type, choiceKey: `${type}:${origin}:x:0`, source: { origin, id: 'x' } } as unknown as PendingChoice;
}

describe('isClaimedByBuilderStep', () => {
  it.each([
    ['skill-choice', 'background'],
    ['expertise-choice', 'class'],
    ['language-choice', 'species'],
    ['tool-choice', 'background'],
    ['weapon-mastery-choice', 'class'],
    ['bundle-choice', 'class'],
    ['subclass', 'class'],
    ['fighting-style-choice', 'class'],
    ['feature-choice', 'class'],
    ['feature-choice', 'subclass'],
    ['feature-choice', 'feat'],
    ['feature-choice', 'background'],
    ['spell-choice', 'class'],
    ['spell-choice', 'background'],
    ['spell-choice', 'feat'],
    ['lineage-choice', 'species'],
    ['feat-choice', 'species'],
    ['asi', 'background'],
  ] as const)('a step renders %s from %s', (type, origin) => {
    expect(isClaimedByBuilderStep(choice(type, origin))).toBe(true);
  });

  it.each([
    // Level 4+ rows in the builder: class ASI / feat picks have no dedicated step.
    ['asi', 'class'],
    ['feat-choice', 'class'],
    ['spell-choice', 'subclass'],
    ['bundle-choice', 'background'],
    ['ability-choice', 'feat'],
    ['saving-throw-choice', 'subclass'],
    ['damage-choice', 'class'],
  ] as const)('%s from %s goes to the catch-all section', (type, origin) => {
    expect(isClaimedByBuilderStep(choice(type, origin))).toBe(false);
  });

  it('shows (does not claim) a choice of an unknown type that slips through at runtime', () => {
    expect(isClaimedByBuilderStep(choice('mystery-choice' as PendingChoice['type'], 'class'))).toBe(false);
  });
});

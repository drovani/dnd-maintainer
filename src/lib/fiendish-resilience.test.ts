import { describe, it, expect } from 'vitest';
import {
  FIENDISH_RESILIENCE_FEATURE_ID,
  FIENDISH_RESILIENCE_TYPES,
  getFiendishResilienceType,
  withFiendishResilienceType,
} from '@/lib/fiendish-resilience';

describe('Fiendish Resilience rest choice', () => {
  it('offers every damage type except Force', () => {
    expect(FIENDISH_RESILIENCE_TYPES).not.toContain('force');
    expect(FIENDISH_RESILIENCE_TYPES).toHaveLength(12);
  });

  it.each([
    [null, null],
    [{}, null],
    [{ [FIENDISH_RESILIENCE_FEATURE_ID]: 'fire' }, 'fire'],
    [{ [FIENDISH_RESILIENCE_FEATURE_ID]: 'force' }, null],
    [{ [FIENDISH_RESILIENCE_FEATURE_ID]: 'banana' }, null],
  ])('reads %j as %s', (restChoices, expected) => {
    expect(getFiendishResilienceType({ rest_choices: restChoices })).toBe(expected);
  });

  it('sets, replaces and keeps other rest choices', () => {
    const other = { 'some-other-feature': 'x' };
    expect(withFiendishResilienceType(other, 'cold')).toEqual({ ...other, [FIENDISH_RESILIENCE_FEATURE_ID]: 'cold' });
    expect(withFiendishResilienceType({ [FIENDISH_RESILIENCE_FEATURE_ID]: 'cold' }, 'fire')).toEqual({
      [FIENDISH_RESILIENCE_FEATURE_ID]: 'fire',
    });
  });

  it('keeps the type when it is chosen again after a rest', () => {
    expect(withFiendishResilienceType({ [FIENDISH_RESILIENCE_FEATURE_ID]: 'cold' }, 'cold')).toEqual({
      [FIENDISH_RESILIENCE_FEATURE_ID]: 'cold',
    });
  });

  it('clears when null is passed', () => {
    expect(withFiendishResilienceType({ [FIENDISH_RESILIENCE_FEATURE_ID]: 'cold' }, null)).toEqual({});
    expect(withFiendishResilienceType(null, null)).toEqual({});
  });
});

import { DAMAGE_TYPES, type DamageTypeId } from '@/types/grants';
import type { Character } from '@/types/database';

/** Fiend Patron L10 feature id; also the `rest_choices` key that stores the chosen damage type. */
export const FIENDISH_RESILIENCE_FEATURE_ID = 'fiendpatron-fiendish-resilience';

/** Fiendish Resilience may resist any damage type other than Force (SRD 5.2.1). */
export const FIENDISH_RESILIENCE_TYPES: readonly DamageTypeId[] = DAMAGE_TYPES.filter((t) => t !== 'force');

function isFiendishResilienceType(value: unknown): value is DamageTypeId {
  return typeof value === 'string' && (FIENDISH_RESILIENCE_TYPES as readonly string[]).includes(value);
}

/** The damage type currently chosen for Fiendish Resilience, or null when none (or an invalid one) is stored. */
export function getFiendishResilienceType(character: {
  readonly rest_choices?: Character['rest_choices'] | null;
}): DamageTypeId | null {
  const value = character.rest_choices?.[FIENDISH_RESILIENCE_FEATURE_ID];
  return isFiendishResilienceType(value) ? value : null;
}

/**
 * The `rest_choices` value after choosing `damageType` for Fiendish Resilience, or clearing it with
 * null. Re-choosing the current type keeps it. Other features' rest choices are kept.
 */
export function withFiendishResilienceType(
  restChoices: Character['rest_choices'] | null | undefined,
  damageType: DamageTypeId | null
): Readonly<Record<string, string>> {
  const next: Record<string, string> = { ...(restChoices ?? {}) };
  if (damageType === null) {
    delete next[FIENDISH_RESILIENCE_FEATURE_ID];
  } else {
    next[FIENDISH_RESILIENCE_FEATURE_ID] = damageType;
  }
  return next;
}

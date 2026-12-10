import type { GrantBundle } from '@/types/sources';
import type { ResolvedAbility, ResolvedFeature } from '@/types/resolved';
import type { AbilityKey } from '@/lib/dnd-helpers';
import { collectGrantsByType } from '@/lib/resolver/helpers';

/** Paladin 18: "Your Aura of Protection is now a 30-foot Emanation." */
export const AURA_EXPANSION_FEATURE_ID = 'paladin-aura-expansion';
const AURA_OF_PROTECTION_FT = 10;
const EXPANDED_AURA_OF_PROTECTION_FT = 30;

export function resolveFeatures(
  bundles: readonly GrantBundle[],
  abilities: Readonly<Record<AbilityKey, ResolvedAbility>>,
  proficiencyBonus: number
): readonly ResolvedFeature[] {
  const featureGrants = collectGrantsByType(bundles, 'feature');
  const auraRadiusFt = featureGrants.some(({ grant }) => grant.feature.id === AURA_EXPANSION_FEATURE_ID)
    ? EXPANDED_AURA_OF_PROTECTION_FT
    : AURA_OF_PROTECTION_FT;
  return featureGrants.map(({ grant, source }) => {
    const { feature } = grant;
    return {
      feature,
      source,
      ...(feature.saveDC ? { saveDC: 8 + proficiencyBonus + abilities[feature.saveDC.dcAbility].modifier } : {}),
      ...(feature.inAuraOfProtection ? { auraRadiusFt } : {}),
    };
  });
}

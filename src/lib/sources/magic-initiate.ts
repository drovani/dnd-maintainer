import type { FeatureChoiceGrant, Grant } from '@/types/grants';
import { createChoiceKey, type ChoiceOrigin } from '@/types/choices';

/** The spell lists Magic Initiate can draw from in the 2024 PHB. */
export type MagicInitiateList = 'cleric' | 'druid' | 'wizard';

/**
 * Magic Initiate's spell picks: two cantrips and one level 1 spell from `list`.
 * Used by the feat itself and by the backgrounds that grant it with a fixed list
 * (Acolyte → Cleric, Guide → Druid, Sage → Wizard). `firstIndex` and `firstIndex + 1`
 * are the choice-key indexes for the cantrip and level 1 picks. The level 1 spell is always
 * prepared.
 */
export function magicInitiateSpellChoices(
  origin: ChoiceOrigin,
  id: string,
  list: MagicInitiateList,
  firstIndex: number
): readonly Grant[] {
  return [
    {
      type: 'spell-choice',
      key: createChoiceKey('spell-choice', origin, id, firstIndex),
      count: 2,
      spellList: list,
      spellLevel: 0,
    },
    {
      type: 'spell-choice',
      key: createChoiceKey('spell-choice', origin, id, firstIndex + 1),
      count: 1,
      spellList: list,
      spellLevel: 1,
      alwaysPrepared: true,
    },
  ];
}

/** The spellcasting abilities Magic Initiate lets you choose from (2024 PHB / SRD 5.2.1). */
export const MAGIC_INITIATE_ABILITIES = ['int', 'wis', 'cha'] as const;

/**
 * Magic Initiate's spellcasting ability: Intelligence, Wisdom or Charisma, chosen when the feat is
 * taken. Each option grants a `feat`-sourced spellcasting grant, which the resolver reports only in
 * `ResolvedSpellcasting.featCasting` (never as the main class profile; the PDF export falls back to
 * it for a character with no class spellcasting). `index` is the feature-choice key index, distinct
 * from the list choice's.
 */
export function magicInitiateAbilityChoice(origin: ChoiceOrigin, id: string, index: number): FeatureChoiceGrant {
  return {
    type: 'feature-choice',
    key: createChoiceKey('feature-choice', origin, id, index),
    // Every copy of Magic Initiate may use the same ability; only the spell list must differ.
    sameOptionOnRepeat: true,
    options: [
      {
        optionId: 'int',
        featureId: 'feat-magic-initiate-ability-int',
        grants: [{ type: 'spellcasting', ability: 'int', source: 'feat' }],
      },
      {
        optionId: 'wis',
        featureId: 'feat-magic-initiate-ability-wis',
        grants: [{ type: 'spellcasting', ability: 'wis', source: 'feat' }],
      },
      {
        optionId: 'cha',
        featureId: 'feat-magic-initiate-ability-cha',
        grants: [{ type: 'spellcasting', ability: 'cha', source: 'feat' }],
      },
    ],
  };
}

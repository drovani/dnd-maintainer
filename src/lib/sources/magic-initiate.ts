import type { Grant } from '@/types/grants';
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

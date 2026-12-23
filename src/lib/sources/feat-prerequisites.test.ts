import { describe, expect, it } from 'vitest';
import type { ArmorProficiencyId, FeatId, SpeciesId, ClassId } from '@/lib/dnd-helpers';
import { resolveCharacter } from '@/lib/resolver';
import { collectBundles } from '@/lib/sources';
import {
  featPrerequisiteContext,
  getUnmetFeatPrerequisites,
  type FeatPrerequisiteContext,
} from '@/lib/sources/feat-prerequisites';
import { createChoiceKey, type CharacterBuild } from '@/types/choices';

const context = (overrides: Partial<FeatPrerequisiteContext> = {}): FeatPrerequisiteContext => ({
  level: 4,
  abilities: {
    str: { total: 10 },
    dex: { total: 10 },
    con: { total: 10 },
    int: { total: 10 },
    wis: { total: 10 },
    cha: { total: 10 },
  },
  armorProficiencies: [],
  hasSpellcasting: false,
  ...overrides,
});
const isBlocked = (featId: FeatId, c: FeatPrerequisiteContext) => getUnmetFeatPrerequisites(c).has(featId);

describe('getUnmetFeatPrerequisites', () => {
  it('accepts any one of the listed abilities at 13', () => {
    const base = context();
    expect(isBlocked('athlete', base)).toBe(true);
    expect(isBlocked('athlete', context({ abilities: { ...base.abilities, dex: { total: 12 } } }))).toBe(true);
    expect(isBlocked('athlete', context({ abilities: { ...base.abilities, dex: { total: 13 } } }))).toBe(false);
    expect(isBlocked('athlete', context({ abilities: { ...base.abilities, str: { total: 13 } } }))).toBe(false);
  });

  it.each<[FeatId, ArmorProficiencyId]>([
    ['moderately-armored', 'light'],
    ['heavily-armored', 'medium'],
    ['heavily-armored', 'medium-nonmetal'],
    ['heavy-armor-master', 'heavy'],
    ['shield-master', 'shields'],
  ])('%s needs %s training', (featId, armor) => {
    expect(isBlocked(featId, context())).toBe(true);
    expect(isBlocked(featId, context({ armorProficiencies: [{ value: armor }] }))).toBe(false);
  });

  it('enforces the level and leaves feats with no other requirement open', () => {
    expect(isBlocked('durable', context({ level: 3 }))).toBe(true);
    expect(isBlocked('durable', context())).toBe(false);
    expect(isBlocked('weapon-master', context())).toBe(false);
  });
});

describe('Spellcasting requirement on real builds', () => {
  const contextFor = (classId: ClassId, levels: number, choices: CharacterBuild['choices'] = {}) => {
    const build: CharacterBuild = {
      speciesId: 'human' as SpeciesId,
      backgroundId: 'acolyte',
      baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      abilityMethod: 'standard-array',
      levels: Array.from({ length: levels }, (_, i) => ({ classId, classLevel: i + 1, hpRoll: null })),
      choices,
      feats: [],
      activeItems: [],
    };
    const { bundles } = collectBundles(build);
    const resolved = resolveCharacter({ baseAbilities: build.baseAbilities, level: levels, bundles, choices });
    return featPrerequisiteContext(resolved, bundles, 4);
  };

  it('blocks a Fighter whose only spells come from Magic Initiate (Acolyte)', () => {
    expect(isBlocked('spell-sniper', contextFor('fighter', 3))).toBe(true);
  });

  it('allows an Eldritch Knight, a Wizard and a Warlock', () => {
    const subclass = createChoiceKey('subclass', 'class', 'fighter', 0);
    const knight = contextFor('fighter', 3, {
      [subclass]: { type: 'subclass' as const, subclassId: 'eldritchknight' as const },
    });
    for (const c of [knight, contextFor('wizard', 3), contextFor('warlock', 3)]) {
      expect(isBlocked('spell-sniper', c)).toBe(false);
    }
  });
});

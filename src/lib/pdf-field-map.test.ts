import { describe, it, expect } from 'vitest';
import {
  buildFieldValues,
  characterDisplayName,
  collectFeatSources,
  signed,
  splitClassFeatureColumns,
  PDF_SKILLS,
  PDF_ABILITIES,
  TEXT_FIELD_NAMES,
  type FeatGrantInfo,
} from '@/lib/pdf-field-map';
import { requireItemDef } from '@/lib/sources/items';
import i18n from '@/lib/i18n';
import type { Character } from '@/types/database';
import type { AbilityKey } from '@/types/database';
import type { ResolvedAbility, ResolvedCharacter, ResolvedEquipmentItem, ResolvedSkill } from '@/types/resolved';

// Real bundled gamedata translator — the export uses i18n for all user-facing text,
// so tests assert against the actual translations (which also verifies the keys exist).
const tg = i18n.getFixedT('en', 'gamedata');
const NO_FEATS: ReadonlyMap<string, FeatGrantInfo> = new Map();

/** buildFieldValues bound to the real gamedata translator; featSources defaults to none. */
function bfv(
  resolved: ResolvedCharacter,
  character: Character,
  featSources: ReadonlyMap<string, FeatGrantInfo> = NO_FEATS
) {
  return buildFieldValues(resolved, character, tg, featSources);
}

// --- minimal typed fixtures -------------------------------------------------

function ability(score: number): ResolvedAbility {
  return { base: score, bonuses: [], total: score, modifier: Math.floor((score - 10) / 2) };
}

function skill(abilityKey: AbilityKey, bonus: number, proficient = false): ResolvedSkill {
  return { ability: abilityKey, proficient, expertise: false, bonus, breakdown: [], sources: [] };
}

function equippedWeapon(itemId: string, quantity = 1): ResolvedEquipmentItem {
  return {
    itemId,
    itemDef: requireItemDef(itemId),
    quantity,
    source: { origin: 'loot', description: 'test' },
    equipped: true,
  };
}

const SKILL_ABILITY: Record<string, AbilityKey> = {
  acrobatics: 'dex',
  animalhandling: 'wis',
  arcana: 'int',
  athletics: 'str',
  deception: 'cha',
  history: 'int',
  insight: 'wis',
  intimidation: 'cha',
  investigation: 'int',
  medicine: 'wis',
  nature: 'int',
  perception: 'wis',
  performance: 'cha',
  persuasion: 'cha',
  religion: 'int',
  sleightofhand: 'dex',
  stealth: 'dex',
  survival: 'wis',
};

function makeResolved(overrides: Partial<ResolvedCharacter> = {}): ResolvedCharacter {
  const abilities = {
    str: ability(16),
    dex: ability(14),
    con: ability(13),
    int: ability(10),
    wis: ability(12),
    cha: ability(8),
  };
  const skills = Object.fromEntries(
    PDF_SKILLS.map((s) => [s, skill(SKILL_ABILITY[s], 0)])
  ) as ResolvedCharacter['skills'];

  return {
    abilities,
    hitDie: [{ die: 10, count: 5 }],
    hitPoints: { max: 44 },
    speed: { walk: { value: 30, sources: [] } },
    initiative: 2,
    proficiencyBonus: 3,
    armorClass: { calculations: [], bonuses: [], effective: 18 },
    savingThrows: {
      str: { proficient: true, bonus: 6, sources: [], breakdown: [] },
      dex: { proficient: false, bonus: 2, sources: [], breakdown: [] },
      con: { proficient: true, bonus: 4, sources: [], breakdown: [] },
      int: { proficient: false, bonus: 0, sources: [], breakdown: [] },
      wis: { proficient: false, bonus: 1, sources: [], breakdown: [] },
      cha: { proficient: false, bonus: -1, sources: [], breakdown: [] },
    },
    skills,
    armorProficiencies: [],
    weaponProficiencies: [],
    toolProficiencies: [],
    languages: [],
    features: [],
    resistances: [],
    immunities: [],
    spellcasting: null,
    equipment: [],
    attacks: [],
    toolExpertise: [],
    bardicInspiration: null,
    pendingChoices: [],
    weaponMasteries: [],
    resourcePools: [],
    ...overrides,
  };
}

function makeCharacter(overrides: Partial<Character> = {}): Character {
  return {
    id: 'c1',
    slug: 'aragorn',
    previous_slugs: [],
    created_at: '',
    updated_at: '',
    campaign_id: 'camp1',
    name: 'Aragorn',
    player_name: 'Viggo',
    character_type: 'pc',
    species: 'human',
    class: 'fighter',
    subclass: null,
    level: 5,
    background: 'soldier',
    alignment: 'lg',
    gender: null,
    size: null,
    age: null,
    height: null,
    weight: null,
    eye_color: null,
    hair_color: null,
    skin_color: null,
    hit_points_max: 44,
    armor_class: 18,
    speed: 30,
    proficiency_bonus: 3,
    personality_traits: 'Stoic',
    ideals: 'Honor',
    bonds: 'My people',
    flaws: 'Reluctant',
    appearance: 'Weathered ranger',
    backstory: 'Heir of Isildur',
    notes: null,
    portrait_url: null,
    is_active: true,
    status: 'ready',
    weapon_masteries: null,
    heroic_inspiration: false,
    exhaustion_level: 0,
    conditions: [],
    hit_dice_used: null,
    spell_slots_used: null,
    rest_choices: {},
    ...overrides,
  };
}

// --- tests ------------------------------------------------------------------

describe('signed', () => {
  it.each([
    [3, '+3'],
    [0, '+0'],
    [-1, '-1'],
  ])('formats %d as %s', (input, expected) => {
    expect(signed(input)).toBe(expected);
  });
});

describe('buildFieldValues — identity', () => {
  it('maps name, separate class/level, species, background, alignment, size (2024 sheet)', () => {
    const { text } = bfv(makeResolved(), makeCharacter({ size: 'medium' }));
    // The in-sheet name field is just the character name (no player-name field on the 2024 sheet).
    expect(text.characterName).toBe('Aragorn');
    expect(text.class).toBe('Fighter');
    expect(text.level).toBe('5');
    expect(text.species).toBe('Human');
    expect(text.background).toBe('Soldier');
    expect(text.alignment).toBe('Lawful Good');
    expect(text.size).toBe('M'); // single-letter abbreviation on the 2024 sheet
    // No subclass on the base fixture, and the 2024 sheet has no player-name field.
    expect(text.subclass).toBeUndefined();
    expect(text.playerName).toBeUndefined();
  });

  it('emits the subclass in its own field when present', () => {
    const { text } = bfv(makeResolved(), makeCharacter({ subclass: 'champion' }));
    expect(text.subclass).toBe('Champion');
  });

  it('keeps the in-sheet name field as just the character name', () => {
    const pc = bfv(makeResolved(), makeCharacter({ player_name: 'Viggo' }));
    expect(pc.text.characterName).toBe('Aragorn');
  });
});

describe('characterDisplayName (download filename)', () => {
  it('folds player into the name for a PC, e.g. "Sebastian (Sebastian)"', () => {
    expect(characterDisplayName(makeCharacter({ name: 'Sebastian', player_name: 'Sebastian' }))).toBe(
      'Sebastian (Sebastian)'
    );
    expect(characterDisplayName(makeCharacter({ player_name: 'Viggo' }))).toBe('Aragorn (Viggo)');
  });

  it('uses just the name for an NPC or a player-less PC', () => {
    expect(characterDisplayName(makeCharacter({ character_type: 'npc', player_name: 'Ignored' }))).toBe('Aragorn');
    expect(characterDisplayName(makeCharacter({ player_name: null }))).toBe('Aragorn');
  });
});

describe('buildFieldValues — abilities & saves', () => {
  it('maps each ability score and signed modifier', () => {
    const { text } = bfv(makeResolved(), makeCharacter());
    expect(text.strScore).toBe('16');
    expect(text.strMod).toBe('+3');
    expect(text.dexMod).toBe('+2');
    expect(text.chaScore).toBe('8');
    expect(text.chaMod).toBe('-1');
  });

  it('maps saving-throw bonuses (signed) and proficiency checkboxes', () => {
    const { text, checks } = bfv(makeResolved(), makeCharacter());
    expect(text.strSave).toBe('+6');
    expect(text.chaSave).toBe('-1');
    expect(checks.strSaveProf).toBe(true);
    expect(checks.conSaveProf).toBe(true);
    expect(checks.dexSaveProf).toBe(false);
  });

  it('emits a save entry for all six abilities', () => {
    const { text } = bfv(makeResolved(), makeCharacter());
    for (const a of PDF_ABILITIES) {
      expect(text[`${a}Save`]).toMatch(/^[+-]\d+$/);
    }
  });
});

describe('buildFieldValues — skills', () => {
  it('maps signed skill bonuses and proficiency checkboxes', () => {
    const resolved = makeResolved({
      skills: {
        ...makeResolved().skills,
        athletics: skill('str', 6, true),
        stealth: skill('dex', 5, true),
      },
    });
    const { text, checks } = bfv(resolved, makeCharacter());
    expect(text.athletics).toBe('+6');
    expect(checks.athleticsProf).toBe(true);
    expect(text.stealth).toBe('+5');
    expect(checks.stealthProf).toBe(true);
    expect(checks.arcanaProf).toBe(false);
  });
});

describe('buildFieldValues — combat', () => {
  it('maps AC, initiative, speed, max HP, proficiency bonus and passive perception', () => {
    const resolved = makeResolved({
      skills: { ...makeResolved().skills, perception: skill('wis', 4, true) },
    });
    const { text } = bfv(resolved, makeCharacter());
    expect(text.armorClass).toBe('18');
    expect(text.initiative).toBe('+2');
    expect(text.speed).toBe('30 ft');
    expect(text.maxHp).toBe('44');
    expect(text.currentHp).toBe('44'); // freshly-built character starts at full
    expect(text.hitDiceMax).toBe('5d10'); // fixture: 5× d10
    expect(text.profBonus).toBe('+3');
    expect(text.passivePerception).toBe('14'); // 10 + 4
  });

  it('omits hit-dice max when the build has no hit dice', () => {
    const { text } = bfv(makeResolved({ hitDie: [] }), makeCharacter());
    expect(text.hitDiceMax).toBeUndefined();
  });
});

describe('buildFieldValues — attacks', () => {
  it('maps up to three weapon rows with signed attack bonus and damage', () => {
    const resolved = makeResolved({
      attacks: [
        {
          weaponId: 'longsword',
          attackBonus: 6,
          attackBreakdown: [],
          damageDice: '1d8',
          damageBonus: 3,
          damageBreakdown: [],
          damageType: 'slashing',
          properties: [],
          range: 'melee',
        },
      ],
    });
    const { text } = bfv(resolved, makeCharacter());
    expect(text.atk1Name).toBe('Longsword');
    expect(text.atk1Bonus).toBe('+6');
    expect(text.atk1Damage).toBe('1d8+3 Slashing'); // damage type localized via i18n
  });

  it('omits the damage bonus segment when it is zero', () => {
    const resolved = makeResolved({
      attacks: [
        {
          weaponId: 'club',
          attackBonus: 5,
          attackBreakdown: [],
          damageDice: '1d4',
          damageBonus: 0,
          damageBreakdown: [],
          damageType: 'bludgeoning',
          properties: [],
          range: 'melee',
        },
      ],
    });
    const { text } = bfv(resolved, makeCharacter());
    expect(text.atk1Damage).toBe('1d4 Bludgeoning');
  });
});

describe('buildFieldValues — features split (2024 sections)', () => {
  it('splits class features and species traits by grant origin, using i18n names', () => {
    const resolved = makeResolved({
      // Real ids so the i18n names resolve (barbarian-rage → "Rage", human-resourceful → "Resourceful").
      features: [
        { feature: { id: 'barbarian-rage' }, source: { origin: 'class', id: 'barbarian', level: 1 } },
        { feature: { id: 'human-resourceful' }, source: { origin: 'species', id: 'human', level: 0 } },
      ] as ResolvedCharacter['features'],
      weaponMasteries: [{ weaponId: 'longsword', masteryId: 'sap' }],
    });
    const character = makeCharacter({ heroic_inspiration: true, exhaustion_level: 2 });
    const { text, checks } = bfv(resolved, character);
    // i18n display name, NOT the id, and no "Barbarian" class prefix.
    expect(text.classFeatures).toContain('Rage');
    expect(text.classFeatures).not.toContain('barbarian-rage');
    expect(text.classFeatures).toContain('Exhaustion: level 2');
    expect(text.classFeatures).toContain('Weapon Mastery: Longsword (Sap)');
    expect(text.speciesTraits).toContain('Resourceful');
    expect(checks.inspiration).toBe(true);
  });

  it('adds the Aura of Protection size to aura features', () => {
    const resolved = makeResolved({
      features: [
        {
          feature: { id: 'paladin-aura-of-protection', inAuraOfProtection: true },
          source: { origin: 'class', id: 'paladin', level: 6 },
          auraRadiusFt: 30,
        },
      ] as ResolvedCharacter['features'],
    });
    const { text } = bfv(resolved, makeCharacter());
    expect(text.classFeatures).toContain('Aura of Protection (30 ft)');
  });

  it('folds background-granted features into class features rather than dropping them', () => {
    // Backgrounds grant features directly (e.g. Acolyte → feat-magic-initiate-cleric, origin
    // 'background'). These belong to no dedicated 2024 field and are NOT in featSources, so they
    // must land in the catch-all Class Features block — never silently dropped from the sheet.
    const resolved = makeResolved({
      features: [
        { feature: { id: 'feat-magic-initiate-cleric' }, source: { origin: 'background', id: 'acolyte' } },
      ] as ResolvedCharacter['features'],
    });
    const { text } = bfv(resolved, makeCharacter());
    expect(text.classFeatures).toContain('Magic Initiate');
    expect(text.classFeatures).not.toContain('feat-magic-initiate-cleric');
  });

  it('omits the exhaustion / mastery extras from class features when inactive', () => {
    const { text } = bfv(makeResolved(), makeCharacter());
    expect(text.classFeatures).not.toContain('Exhaustion');
    expect(text.classFeatures).not.toContain('Weapon Mastery');
  });

  it('flows overflowing class features into the second column', () => {
    // Rage (~10 lines) + Unarmored Defense (~4) fit the first column; Weapon Mastery (~9 more)
    // would overflow, so it and anything after it move to the second column (Text55).
    const resolved = makeResolved({
      features: [
        { feature: { id: 'barbarian-rage' }, source: { origin: 'class', id: 'barbarian', level: 1 } },
        { feature: { id: 'barbarian-unarmored-defense' }, source: { origin: 'class', id: 'barbarian', level: 1 } },
        { feature: { id: 'barbarian-weapon-mastery' }, source: { origin: 'class', id: 'barbarian', level: 1 } },
        { feature: { id: 'barbarian-reckless-attack' }, source: { origin: 'class', id: 'barbarian', level: 2 } },
      ] as ResolvedCharacter['features'],
    });
    const { text } = bfv(resolved, makeCharacter());
    // Column one: Rage + Unarmored Defense, and NOT the overflow features.
    expect(text.classFeatures).toContain('Rage');
    expect(text.classFeatures).toContain('Unarmored Defense');
    expect(text.classFeatures).not.toContain('Weapon Mastery');
    expect(text.classFeatures).not.toContain('Reckless Attack');
    // Column two: the overflow.
    expect(text.classFeatures2).toContain('Weapon Mastery');
    expect(text.classFeatures2).toContain('Reckless Attack');
  });

  it('leaves the second column empty when the features fit in one column', () => {
    const resolved = makeResolved({
      features: [
        { feature: { id: 'barbarian-rage' }, source: { origin: 'class', id: 'barbarian', level: 1 } },
      ] as ResolvedCharacter['features'],
    });
    const { text, overflowing } = bfv(resolved, makeCharacter());
    expect(text.classFeatures).toContain('Rage');
    expect(text.classFeatures2).toBe('');
    expect(overflowing).toEqual([]);
  });

  it('reports classFeatures as overflowing when both columns are full', () => {
    // 40 one-line features: 17 fill column one, 17 fill column two, 6 are clipped.
    const features = Array.from({ length: 40 }, (_, i) => ({
      feature: { id: `test-feature-${i}` },
      source: { origin: 'class', id: 'barbarian', level: 1 },
    })) as unknown as ResolvedCharacter['features'];
    const { overflowing } = bfv(makeResolved({ features }), makeCharacter());
    expect(overflowing).toEqual(['classFeatures']);
  });

  it('lists feats as "Name (Source)" with the feat description appended', () => {
    const featSources = new Map<string, FeatGrantInfo>([
      ['savage-attacker', { source: { origin: 'background', id: 'soldier' }, decisions: [] }],
      ['tough', { source: { origin: 'species', id: 'human' }, decisions: [] }],
    ]);
    const { text } = bfv(makeResolved(), makeCharacter(), featSources);
    expect(text.feats).toContain('Savage Attacker (Soldier)');
    expect(text.feats).toContain('Tough (Human)');
    // Feat descriptions are appended after an em dash.
    expect(text.feats).toContain('Savage Attacker (Soldier) — Once per turn');
  });

  it('lists a feat\'s chosen options, e.g. "Skilled (Human): Nature, Athletics"', () => {
    const featSources = new Map<string, FeatGrantInfo>([
      [
        'skilled',
        {
          source: { origin: 'species', id: 'human' },
          decisions: [{ type: 'skill-choice', skills: ['nature', 'athletics'] }],
        },
      ],
    ]);
    const { text } = bfv(makeResolved(), makeCharacter(), featSources);
    expect(text.feats).toContain('Skilled (Human): Nature, Athletics');
    expect(text.feats).toContain('Gain proficiency'); // description still appended
  });
});

describe('collectFeatSources', () => {
  it("attributes feats to their granters and gathers a feat's own choices", () => {
    const featChoiceKey = 'feat-choice:species:human:0';
    const skilledChoiceKey = 'skill-choice:feat:skilled:0';
    const bundles = [
      // Soldier grants Savage Attacker directly.
      { source: { origin: 'background', id: 'soldier' }, grants: [{ type: 'feat', featId: 'savage-attacker' }] },
      // Human's Versatile feat-choice (resolved below to Skilled).
      {
        source: { origin: 'species', id: 'human' },
        grants: [{ type: 'feat-choice', key: featChoiceKey, from: null, category: 'origin' }],
      },
      // collectBundles expands the chosen Skilled feat, which carries its own skill-choice.
      {
        source: { origin: 'feat', id: 'skilled' },
        grants: [{ type: 'proficiency-choice', category: 'skill', key: skilledChoiceKey, count: 3, from: null }],
      },
    ] as unknown as Parameters<typeof collectFeatSources>[0];
    const choices = {
      [featChoiceKey]: { type: 'feat-choice', featId: 'skilled' },
      [skilledChoiceKey]: { type: 'skill-choice', skills: ['nature', 'athletics'] },
    } as unknown as Parameters<typeof collectFeatSources>[1];

    const map = collectFeatSources(bundles, choices);
    // Savage Attacker came from the background.
    expect(map.get('savage-attacker')?.source).toEqual({ origin: 'background', id: 'soldier' });
    // Skilled came from the species feat-choice, and its own skill-choice was gathered.
    expect(map.get('skilled')?.source).toEqual({ origin: 'species', id: 'human' });
    expect(map.get('skilled')?.decisions).toContainEqual({ type: 'skill-choice', skills: ['nature', 'athletics'] });
  });

  it('leaves out picks for a choice the character no longer has', () => {
    const bundles = [
      { source: { origin: 'background', id: 'soldier' }, grants: [{ type: 'feat', featId: 'skilled' }] },
    ] as unknown as Parameters<typeof collectFeatSources>[0];
    const choices = {
      'skill-choice:feat:skilled:0': { type: 'skill-choice', skills: ['nature'] },
    } as unknown as Parameters<typeof collectFeatSources>[1];
    expect(collectFeatSources(bundles, choices).get('skilled')?.decisions).toEqual([]);
  });
});

describe('buildFieldValues — equipment & backstory', () => {
  it('lists equipment with quantity multipliers and merges personality + backstory', () => {
    const resolved = makeResolved({
      equipment: [equippedWeapon('longsword'), equippedWeapon('dagger', 2)],
    });
    const { text } = bfv(resolved, makeCharacter());
    expect(text.equipment).toContain('Longsword');
    expect(text.equipment).toContain('Dagger ×2');
    // The 2024 sheet has a single combined Backstory & Personality block.
    expect(text.backstory).toContain('Heir of Isildur');
    expect(text.backstory).toContain('Personality Traits: Stoic');
    expect(text.backstory).toContain('Ideals: Honor');
    expect(text.backstory).toContain('Bonds: My people');
    expect(text.backstory).toContain('Flaws: Reluctant');
  });
});

describe('splitClassFeatureColumns', () => {
  const short = (n: number) => Array.from({ length: n }, (_, i) => `Feature ${i}`);

  it('does not overflow when everything fits in the two columns', () => {
    const { columns, overflows } = splitClassFeatureColumns(short(34));
    expect(columns[0].split('\n')).toHaveLength(17);
    expect(columns[1].split('\n')).toHaveLength(17);
    expect(overflows).toBe(false);
  });

  it('overflows when the second column needs more than its capacity', () => {
    expect(splitClassFeatureColumns(short(35)).overflows).toBe(true);
  });

  it('overflows when a single feature is taller than the first column', () => {
    // 40 chars per line × 17 lines = 680 chars per column; one 800-char line cannot fit.
    const { columns, overflows } = splitClassFeatureColumns(['x'.repeat(800)]);
    expect(columns[1]).toBe('');
    expect(overflows).toBe(true);
  });

  it('does not overflow for an empty list', () => {
    expect(splitClassFeatureColumns([])).toEqual({ columns: ['', ''], overflows: false });
  });
});

describe('buildFieldValues — 2024 proficiencies & languages', () => {
  it('renders weapon/tool/language text and armor-training checkboxes', () => {
    const sourced = <T>(value: T) => ({ value, sources: [] });
    const resolved = makeResolved({
      weaponProficiencies: [sourced('simple'), sourced('martial')] as ResolvedCharacter['weaponProficiencies'],
      toolProficiencies: [sourced('thievestools')] as ResolvedCharacter['toolProficiencies'],
      languages: [sourced('common'), sourced('elvish')] as ResolvedCharacter['languages'],
      armorProficiencies: [
        sourced('light'),
        sourced('medium'),
        sourced('shields'),
      ] as ResolvedCharacter['armorProficiencies'],
    });
    const { text, checks } = bfv(resolved, makeCharacter());
    expect(text.weaponProficienciesText).toBe('Simple, Martial');
    // Proper localized name from i18n (not a title-cased id).
    expect(text.toolProficienciesText).toBe("Thieves' Tools");
    expect(text.languages).toBe('Common, Elvish');
    expect(checks.armorLight).toBe(true);
    expect(checks.armorMedium).toBe(true);
    expect(checks.armorHeavy).toBe(false);
    expect(checks.armorShields).toBe(true);
  });

  it('marks tools with Expertise, leaving the others plain', () => {
    const sourced = <T>(value: T) => ({ value, sources: [] });
    const resolved = makeResolved({
      toolProficiencies: [sourced('thievestools'), sourced('herbalismkit')] as ResolvedCharacter['toolProficiencies'],
      toolExpertise: ['thievestools'] as ResolvedCharacter['toolExpertise'],
    });
    const { text } = bfv(resolved, makeCharacter());
    expect(text.toolProficienciesText).toBe("Thieves' Tools (Expertise), Herbalism Kit");
  });
});

describe('buildFieldValues — spellcasting', () => {
  it('maps save DC, attack bonus, ability and modifier when the character casts', () => {
    const resolved = makeResolved({
      spellcasting: {
        ability: 'int',
        spellSaveDC: 15,
        spellAttackBonus: 7,
        cantrips: [],
        cantripsKnown: 0,
        knownSpells: [],
        spellsKnown: [],
        alwaysPreparedSpells: [],
        slots: [4, 3, 2],
        preparedCount: 0,
        pactMagic: null,
        featCasting: [],
      },
    });
    const { text } = bfv(resolved, makeCharacter({ class: 'wizard' }));
    expect(text.spellSaveDc).toBe('15');
    expect(text.spellAttackBonus).toBe('+7');
    expect(text.spellcastingAbility).toBe('Intelligence');
    expect(text.spellcastingModifier).toBe('+0'); // int 10 → +0
    // The 2024 sheet has no spellcasting-class field.
    expect(text.spellcastingClass).toBeUndefined();
  });

  it('falls back to Magic Initiate for a character with no class spellcasting', () => {
    const resolved = makeResolved({
      spellcasting: {
        ability: null,
        spellSaveDC: null,
        spellAttackBonus: null,
        cantrips: ['guidance'],
        cantripsKnown: 2,
        knownSpells: [],
        spellsKnown: [],
        alwaysPreparedSpells: [],
        slots: [],
        preparedCount: 0,
        pactMagic: null,
        featCasting: [
          { origin: 'background', sourceId: 'acolyte', ability: 'wis', spellSaveDC: 11, spellAttackBonus: 3 },
        ],
      },
    });
    const { text } = bfv(resolved, makeCharacter({ class: 'fighter' }));
    expect(text.spellcastingAbility).toBe('Wisdom');
    expect(text.spellSaveDc).toBe('11');
    expect(text.spellAttackBonus).toBe('+3');
  });

  it('omits spell fields entirely for a non-caster', () => {
    const { text } = bfv(makeResolved(), makeCharacter());
    expect(text.spellSaveDc).toBeUndefined();
    expect(text.spellAttackBonus).toBeUndefined();
  });

  it('writes spell slot totals to correct non-linear PDF fields for a non-warlock caster', () => {
    // Slots: 4 at L1, 3 at L2, 2 at L3, 1 at L5 (index 4). The 3×3 grid is non-linear:
    //   L5 → Text116 (NOT Text116's linear neighbor Text115 which is L6).
    // This test guards that the mapping is applied from SPELL_SLOT_FIELDS_BY_LEVEL, not naively.
    const resolved = makeResolved({
      spellcasting: {
        ability: 'int',
        spellSaveDC: 14,
        spellAttackBonus: 6,
        cantrips: [],
        cantripsKnown: 0,
        knownSpells: [],
        spellsKnown: [],
        alwaysPreparedSpells: [],
        slots: [4, 3, 2, 0, 1], // L1=4, L2=3, L3=2, L4=0, L5=1
        preparedCount: 0,
        pactMagic: null,
        featCasting: [],
      },
    });
    const { text } = bfv(resolved, makeCharacter({ class: 'wizard' }));

    // Verify written values
    expect(text.spellSlotsL1).toBe('4');
    expect(text.spellSlotsL2).toBe('3');
    expect(text.spellSlotsL3).toBe('2');
    expect(text.spellSlotsL5).toBe('1');

    // L4 has 0 slots — should not be emitted
    expect(text.spellSlotsL4).toBeUndefined();

    // Verify physical field bindings (non-linear grid guard):
    // L5 → Text116 (index 4), NOT the linear neighbor
    expect(TEXT_FIELD_NAMES['spellSlotsL1']).toBe('Text112');
    expect(TEXT_FIELD_NAMES['spellSlotsL2']).toBe('Text113');
    expect(TEXT_FIELD_NAMES['spellSlotsL3']).toBe('Text114');
    expect(TEXT_FIELD_NAMES['spellSlotsL4']).toBe('Text117'); // L4 is Text117, not Text115/116
    expect(TEXT_FIELD_NAMES['spellSlotsL5']).toBe('Text116'); // L5 is Text116
    expect(TEXT_FIELD_NAMES['spellSlotsL6']).toBe('Text115'); // L6 is Text115
    expect(TEXT_FIELD_NAMES['spellSlotsL7']).toBe('Text118');
    expect(TEXT_FIELD_NAMES['spellSlotsL8']).toBe('Text119');
    expect(TEXT_FIELD_NAMES['spellSlotsL9']).toBe('Text120');
  });

  it('writes pact magic composite slot field for a warlock, does not populate slot grid', () => {
    const resolved = makeResolved({
      spellcasting: {
        ability: 'cha',
        spellSaveDC: 14,
        spellAttackBonus: 6,
        cantrips: [],
        cantripsKnown: 0,
        knownSpells: [],
        spellsKnown: [],
        alwaysPreparedSpells: [],
        slots: [], // warlocks have empty slots
        preparedCount: 0,
        pactMagic: { count: 2, slotLevel: 1 },
        featCasting: [],
      },
    });
    const { text } = bfv(resolved, makeCharacter({ class: 'warlock' }));

    expect(text.pactMagicSlots).toBe('2 @ L1');
    expect(TEXT_FIELD_NAMES['pactMagicSlots']).toBe('Text108');

    // Standard slot fields should NOT be populated for a warlock
    for (let lvl = 1; lvl <= 9; lvl++) {
      expect(text[`spellSlotsL${lvl}`]).toBeUndefined();
    }
  });

  it('fills spell list rows with cantrips first then leveled spells, grouped by level', () => {
    // A wizard with 1 cantrip, 2 level-1 spells, 1 level-2 spell.
    // Expected order: cantrip (L0), then L1 spells, then L2 spell.
    const resolved = makeResolved({
      spellcasting: {
        ability: 'int',
        spellSaveDC: 14,
        spellAttackBonus: 6,
        cantrips: ['fire-bolt'],
        cantripsKnown: 1,
        knownSpells: [
          { spellId: 'magic-missile', spellLevel: 1 },
          { spellId: 'burning-hands', spellLevel: 1 },
          { spellId: 'misty-step', spellLevel: 2 },
        ],
        spellsKnown: [],
        alwaysPreparedSpells: [],
        slots: [4, 3],
        preparedCount: 0,
        pactMagic: null,
        featCasting: [],
      },
    });
    const { text } = bfv(resolved, makeCharacter({ class: 'wizard' }));

    // Row 0: fire-bolt (cantrip, L0) — left column
    expect(text.spellRow0Level).toBe('0');
    expect(text.spellRow0Name).toBeTruthy();
    expect(TEXT_FIELD_NAMES['spellRow0Name']).toBe('Text106.0');
    expect(TEXT_FIELD_NAMES['spellRow0Level']).toBe('Text105.0');

    // Rows 1–2: magic-missile and burning-hands (L1), both in left column
    expect(text.spellRow1Level).toBe('1');
    expect(text.spellRow2Level).toBe('1');
    expect(TEXT_FIELD_NAMES['spellRow1Name']).toBe('Text106.1');
    expect(TEXT_FIELD_NAMES['spellRow2Level']).toBe('Text105.2');

    // Row 3: misty-step (L2), still in left column
    expect(text.spellRow3Level).toBe('2');
    expect(TEXT_FIELD_NAMES['spellRow3Name']).toBe('Text106.3');

    // Row 4 should not be populated (only 4 spells total)
    expect(text.spellRow4Name).toBeUndefined();

    // Verify right-column binding starts at row 30
    expect(TEXT_FIELD_NAMES['spellRow30Name']).toBe('Text109.0');
    expect(TEXT_FIELD_NAMES['spellRow30Level']).toBe('Text107.0');
    expect(TEXT_FIELD_NAMES['spellRow59Name']).toBe('Text109.29');
    expect(TEXT_FIELD_NAMES['spellRow59Level']).toBe('Text107.29');
  });
});

describe('buildFieldValues — speed', () => {
  it('renders walk-only speed as bare value', () => {
    const { text } = bfv(makeResolved({ speed: { walk: { value: 30, sources: [] } } }), makeCharacter());
    expect(text.speed).toBe('30 ft');
  });

  it('composes walk + fly with a condition into a multi-mode string', () => {
    const resolved = makeResolved({
      speed: {
        walk: { value: 30, sources: [] },
        fly: { value: 30, condition: 'not-enclosed', sources: [] },
      },
    });
    const { text } = bfv(resolved, makeCharacter());
    expect(text.speed).toBe('30 ft, Fly 30 ft (not-enclosed)');
  });

  it('composes walk + fly + swim preserving mode order', () => {
    const resolved = makeResolved({
      speed: {
        walk: { value: 35, sources: [] },
        fly: { value: 60, sources: [] },
        swim: { value: 15, sources: [] },
      },
    });
    const { text } = bfv(resolved, makeCharacter());
    expect(text.speed).toBe('35 ft, Fly 60 ft, Swim 15 ft');
  });

  it('renders non-walk-only speed when walk is absent', () => {
    const resolved = makeResolved({
      speed: {
        swim: { value: 40, sources: [] },
      },
    });
    const { text } = bfv(resolved, makeCharacter());
    expect(text.speed).toBe('Swim 40 ft');
  });

  it('returns empty string when no speed modes are present', () => {
    const resolved = makeResolved({ speed: {} });
    const { text } = bfv(resolved, makeCharacter());
    expect(text.speed).toBe('');
  });
});

import { describe, it, expect, vi, onTestFinished } from 'vitest';
import type { FeatSource, ItemSource } from '@/types/sources';

const mockFeatSources = vi.hoisted<{ value: readonly FeatSource[] | null }>(() => ({ value: null }));

vi.mock('@/lib/sources/feats', async (importActual) => {
  const actual = await importActual<typeof import('@/lib/sources/feats')>();
  return {
    get FEAT_SOURCES() {
      return mockFeatSources.value ?? actual.FEAT_SOURCES;
    },
  };
});

const mockItemSources = vi.hoisted<{ value: readonly ItemSource[] | null }>(() => ({ value: null }));

vi.mock('@/lib/sources/items', async (importActual) => {
  const actual = await importActual<typeof import('@/lib/sources/items')>();
  return {
    ...actual,
    get ITEM_SOURCES() {
      return mockItemSources.value ?? actual.ITEM_SOURCES;
    },
  };
});

import {
  getSpeciesSource,
  getClassSource,
  getSubclassSource,
  getBackgroundSource,
  getFeatSource,
  getItemSource,
  collectBundles,
  gateGrantsByMinClassLevel,
  SPECIES_SOURCES,
  CLASS_SOURCES,
  SUBCLASS_SOURCES,
  BACKGROUND_SOURCES,
  FEAT_SOURCES,
} from '@/lib/sources';
import type { GrantBundle } from '@/types/sources';
import { resolveCharacter } from '@/lib/resolver';
import type { CharacterBuild, ChoiceDecision, ChoiceKey } from '@/types/choices';
import { createChoiceKey } from '@/types/choices';
import type { SpeciesId, BackgroundId, ClassId, FeatId } from '@/lib/dnd-helpers';
import type { SubclassId } from '@/types/sources';
import type { SpellId } from '@/types/spells';

const humanFighterL1Build: CharacterBuild = {
  speciesId: 'human' as SpeciesId,
  backgroundId: 'soldier' as BackgroundId,
  baseAbilities: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
  abilityMethod: 'standard-array',
  levels: [{ classId: 'fighter' as ClassId, classLevel: 1, hpRoll: null }],
  choices: {},
  feats: [],
  activeItems: [],
};

/**
 * No shipped subclass uses a build-time damage-choice any more (Zealot Divine Fury is now chosen
 * per hit, #305). These tests keep the generic damage-choice expansion covered by temporarily
 * giving the Zealot its old L3 damage-choice grant.
 */
function useZealotDamageChoiceFixture(): void {
  const original = SUBCLASS_SOURCES.zealot;
  SUBCLASS_SOURCES.zealot = {
    features: [
      {
        classLevel: 3,
        grants: [
          {
            type: 'damage-choice',
            key: createChoiceKey('damage-choice', 'class', 'barbarian', 0),
            count: 1,
            from: ['radiant', 'necrotic'],
            featureIdPrefix: 'zealot-divine-fury',
          },
        ],
      },
    ],
  };
  onTestFinished(() => {
    SUBCLASS_SOURCES.zealot = original;
  });
}

describe('getSpeciesSource', () => {
  it('returns a SpeciesSource for human with correct fields', () => {
    const source = getSpeciesSource('human' as SpeciesId);
    expect(source).toBeDefined();
    expect(source?.id).toBe('human');
    expect(source?.defaultSize).toBe('medium');
    expect(source?.defaultSpeed).toBe(30);
    expect(source?.grants).toBeDefined();
    expect(source?.grants.length).toBeGreaterThan(0);
  });
});

describe('getClassSource', () => {
  it('returns a ClassSource for fighter with 20 levels', () => {
    const source = getClassSource('fighter' as Parameters<typeof getClassSource>[0]);
    expect(source).toBeDefined();
    expect(source?.id).toBe('fighter');
    expect(source?.levels).toHaveLength(20);
  });

  it('fighter level 1 has correct grant count', () => {
    const source = getClassSource('fighter' as Parameters<typeof getClassSource>[0]);
    // 1 hit-die + 4 armor + 2 weapon + 2 saving-throw + 1 skill-choice + 1 armor-class + 1 fighting-style-choice + 1 weapon-mastery-choice + 1 feature + 4 bundle-choice + 1 second-wind pool = 19
    expect(source?.levels[0].grants).toHaveLength(19);
  });
});

describe('getSubclassSource', () => {
  it('returns defined for champion', () => {
    expect(getSubclassSource('champion')).toBeDefined();
  });

  it('returns undefined for unknown subclass', () => {
    expect(getSubclassSource('unknown-subclass' as SubclassId)).toBeUndefined();
  });
});

describe('getBackgroundSource', () => {
  it('returns a BackgroundSource for soldier with correct grants', () => {
    const source = getBackgroundSource('soldier' as BackgroundId);
    expect(source).toBeDefined();
    expect(source?.id).toBe('soldier');
    // 1 asi + 2 skill + 1 tool-choice + 1 language-choice + 1 feat = 6
    expect(source?.grants).toHaveLength(6);
  });
});

describe('getFeatSource', () => {
  it('returns a FeatSource for alert with origin category', () => {
    const source = getFeatSource('alert');
    expect(source).toBeDefined();
    expect(source?.id).toBe('alert');
    expect(source?.category).toBe('origin');
    expect(source?.prerequisites).toHaveLength(0);
    expect(source?.grants).toEqual([
      { type: 'feature', feature: { id: 'feat-alert' } },
      { type: 'initiative-bonus', value: 'proficiency-bonus' },
    ]);
  });

  it('returns undefined for unknown feat', () => {
    expect(getFeatSource('nonexistent-feat' as FeatId)).toBeUndefined();
  });
});

describe('getItemSource', () => {
  it('returns undefined', () => {
    expect(getItemSource('longsword')).toBeUndefined();
  });
});

describe('all 2024 backgrounds have correct structure', () => {
  const EXPECTED_BACKGROUNDS = [
    { id: 'acolyte', fromPool: ['int', 'wis', 'cha'] },
    { id: 'artisan', fromPool: ['str', 'dex', 'int'] },
    { id: 'charlatan', fromPool: ['dex', 'con', 'cha'] },
    { id: 'criminal', fromPool: ['dex', 'con', 'int'] },
    { id: 'entertainer', fromPool: ['str', 'dex', 'cha'] },
    { id: 'farmer', fromPool: ['str', 'con', 'wis'] },
    { id: 'guard', fromPool: ['str', 'int', 'wis'] },
    { id: 'guide', fromPool: ['dex', 'con', 'wis'] },
    { id: 'hermit', fromPool: ['con', 'wis', 'cha'] },
    { id: 'merchant', fromPool: ['con', 'int', 'cha'] },
    { id: 'noble', fromPool: ['str', 'int', 'cha'] },
    { id: 'sage', fromPool: ['con', 'int', 'wis'] },
    { id: 'sailor', fromPool: ['str', 'dex', 'con'] },
    { id: 'scribe', fromPool: ['dex', 'int', 'wis'] },
    { id: 'soldier', fromPool: ['str', 'dex', 'con'] },
    { id: 'wayfarer', fromPool: ['dex', 'wis', 'cha'] },
  ] as const;

  it.each(EXPECTED_BACKGROUNDS)('$id has ASI grant with 3 points and correct from pool', ({ id, fromPool }) => {
    const source = getBackgroundSource(id as BackgroundId);
    expect(source).toBeDefined();
    const asiGrant = source?.grants.find((g) => g.type === 'asi');
    expect(asiGrant).toBeDefined();
    if (asiGrant?.type === 'asi') {
      expect(asiGrant.points).toBe(3);
      expect(asiGrant.from).toEqual(fromPool);
    }
  });

  it.each(EXPECTED_BACKGROUNDS)('$id has exactly 2 skill proficiency grants', ({ id }) => {
    const source = getBackgroundSource(id as BackgroundId);
    const skillGrants = source?.grants.filter((g) => g.type === 'proficiency' && g.category === 'skill');
    expect(skillGrants).toHaveLength(2);
  });

  it.each(EXPECTED_BACKGROUNDS)('$id has exactly 1 origin grant (feat or direct feature)', ({ id }) => {
    const source = getBackgroundSource(id as BackgroundId);
    // acolyte/guide/sage grant Magic Initiate as a direct feature (not a feat grant)
    const directMagicInitiateIds = new Set([
      'feat-magic-initiate-cleric',
      'feat-magic-initiate-druid',
      'feat-magic-initiate-wizard',
    ]);
    const hasFeatGrant = source?.grants.some((g) => g.type === 'feat') ?? false;
    const hasDirectMagicInitiateFeature =
      source?.grants.some((g) => g.type === 'feature' && directMagicInitiateIds.has(g.feature.id)) ?? false;
    expect(hasFeatGrant || hasDirectMagicInitiateFeature).toBe(true);
  });
});

describe('collectBundles', () => {
  it('returns 4 bundles for Human Fighter L1 build', () => {
    const { bundles } = collectBundles(humanFighterL1Build);
    // race bundle + class L1 bundle + background bundle + background origin feat bundle = 4
    expect(bundles).toHaveLength(4);
  });

  it('does not throw for unknown IDs', () => {
    const unknownBuild: CharacterBuild = {
      ...humanFighterL1Build,
      speciesId: 'unknown-species' as SpeciesId,
      backgroundId: 'hermit' as BackgroundId,
      levels: [],
    };
    expect(() => collectBundles(unknownBuild)).not.toThrow();
  });

  it('populates warnings array for unknown species ID', () => {
    const unknownBuild: CharacterBuild = {
      ...humanFighterL1Build,
      speciesId: 'unknown-species' as SpeciesId,
      levels: [],
    };
    const { warnings } = collectBundles(unknownBuild);
    expect(warnings.length).toBeGreaterThan(0);
    expect(warnings[0]).toContain('unknown-species');
  });

  it('populates warnings array for unknown feat ID', () => {
    const unknownFeatBuild: CharacterBuild = {
      ...humanFighterL1Build,
      feats: ['nonexistent-feat' as FeatId],
    };
    const { warnings } = collectBundles(unknownFeatBuild);
    expect(warnings.length).toBeGreaterThan(0);
    expect(warnings[0]).toContain('nonexistent-feat');
  });

  it('includes a feat bundle when a valid feat is in build.feats', () => {
    const build: CharacterBuild = { ...humanFighterL1Build, feats: ['alert' as FeatId] };
    const { bundles, warnings } = collectBundles(build);
    expect(warnings).toHaveLength(0);
    const featBundle = bundles.find((b) => b.source.origin === 'feat' && b.source.id === 'alert');
    expect(featBundle).toBeDefined();
    expect(featBundle?.grants).toHaveLength(2);
  });

  it('returns 6 bundles for Fighter L3 without subclass decision', () => {
    const l3Build: CharacterBuild = {
      ...humanFighterL1Build,
      levels: [
        { classId: 'fighter' as ClassId, classLevel: 1, hpRoll: null },
        { classId: 'fighter' as ClassId, classLevel: 2, hpRoll: 8 },
        { classId: 'fighter' as ClassId, classLevel: 3, hpRoll: 7 },
      ],
    };
    const { bundles } = collectBundles(l3Build);
    // race bundle + class L1 + class L2 + class L3 + background + background origin feat = 6
    // (no subclass bundle since no decision)
    expect(bundles).toHaveLength(6);
  });

  it('includes champion subclass bundle at L3 when champion is chosen', () => {
    const subclassKey = createChoiceKey('subclass', 'class', 'fighter', 0);
    const l3BuildWithChampion: CharacterBuild = {
      ...humanFighterL1Build,
      levels: [
        { classId: 'fighter' as ClassId, classLevel: 1, hpRoll: null },
        { classId: 'fighter' as ClassId, classLevel: 2, hpRoll: 8 },
        { classId: 'fighter' as ClassId, classLevel: 3, hpRoll: 7 },
      ],
      choices: {
        [subclassKey]: { type: 'subclass' as const, subclassId: 'champion' as SubclassId },
      },
    };
    const { bundles } = collectBundles(l3BuildWithChampion);
    // race + class L1 + class L2 + class L3 + background + background origin feat + champion L3 subclass bundle = 7
    expect(bundles).toHaveLength(7);
    const subclassBundles = bundles.filter((b) => b.source.origin === 'subclass');
    expect(subclassBundles).toHaveLength(1);
    const subclassBundle = subclassBundles[0];
    expect(subclassBundle.source.origin === 'subclass' && subclassBundle.source.id).toBe('champion');
    expect(subclassBundle.grants).toHaveLength(2);
    const grant = subclassBundle.grants[0];
    expect(grant.type).toBe('feature');
    if (grant.type === 'feature') {
      expect(grant.feature.id).toBe('champion-improved-critical');
    }
  });

  it('excludes subclass features above character level', () => {
    // Champion has features at classLevel 3, 7, 10, 15, 18
    // A L3 fighter should only get the L3 feature, not L7+
    const subclassKey = createChoiceKey('subclass', 'class', 'fighter', 0);
    const l3BuildWithChampion: CharacterBuild = {
      ...humanFighterL1Build,
      levels: [
        { classId: 'fighter' as ClassId, classLevel: 1, hpRoll: null },
        { classId: 'fighter' as ClassId, classLevel: 2, hpRoll: 8 },
        { classId: 'fighter' as ClassId, classLevel: 3, hpRoll: 7 },
      ],
      choices: {
        [subclassKey]: { type: 'subclass' as const, subclassId: 'champion' as SubclassId },
      },
    };
    const { bundles } = collectBundles(l3BuildWithChampion);
    const subclassBundles = bundles.filter((b) => b.source.origin === 'subclass');
    // only L3 feature, not L7, L10, L15, L18
    expect(subclassBundles).toHaveLength(1);
  });

  it('soldier background origin feat: expandedFeats contains savage-attacker', () => {
    const { bundles, expandedFeats } = collectBundles(humanFighterL1Build);
    expect(expandedFeats.has('savage-attacker')).toBe(true);
    const featBundle = bundles.find((b) => b.source.origin === 'feat' && b.source.id === 'savage-attacker');
    expect(featBundle).toBeDefined();
  });

  it('nested feat grant: outer feat is in expandedFeats, inner nested feat is not', () => {
    mockFeatSources.value = [
      {
        id: 'savage-attacker',
        category: 'origin',
        prerequisites: [],
        grants: [
          { type: 'feature', feature: { id: 'feat-savage-attacker' } },
          { type: 'feat', featId: 'nested-inner-feat' as FeatId },
        ],
      },
    ];
    try {
      const { expandedFeats } = collectBundles(humanFighterL1Build);
      expect(expandedFeats.has('savage-attacker')).toBe(true);
      expect(expandedFeats.has('nested-inner-feat' as FeatId)).toBe(false);
    } finally {
      mockFeatSources.value = null;
    }
  });

  it('missing feat source: not added to expandedFeats', () => {
    mockFeatSources.value = [];
    try {
      const { expandedFeats, warnings } = collectBundles(humanFighterL1Build);
      expect(expandedFeats.size).toBe(0);
      expect(warnings.some((w) => w.includes('savage-attacker'))).toBe(true);
    } finally {
      mockFeatSources.value = null;
    }
  });

  it('damage-choice: expands chosen damage type into a feature grant with id `${prefix}-${type}`', () => {
    useZealotDamageChoiceFixture();
    const subclassKey = createChoiceKey('subclass', 'class', 'barbarian', 0);
    const damageKey = createChoiceKey('damage-choice', 'class', 'barbarian', 0);
    const zealotL3Build: CharacterBuild = {
      speciesId: 'human' as SpeciesId,
      backgroundId: 'soldier' as BackgroundId,
      baseAbilities: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
      abilityMethod: 'standard-array',
      levels: [
        { classId: 'barbarian' as ClassId, classLevel: 1, hpRoll: null },
        { classId: 'barbarian' as ClassId, classLevel: 2, hpRoll: 7 },
        { classId: 'barbarian' as ClassId, classLevel: 3, hpRoll: 7 },
      ],
      choices: {
        [subclassKey]: { type: 'subclass' as const, subclassId: 'zealot' as SubclassId },
        [damageKey]: { type: 'damage-choice' as const, damageTypes: ['radiant'] as const },
      },
      feats: [],
      activeItems: [],
    };
    const { bundles } = collectBundles(zealotL3Build);
    const expandedFeature = bundles
      .flatMap((b) => b.grants)
      .find((g) => g.type === 'feature' && g.feature.id === 'zealot-divine-fury-radiant');
    expect(expandedFeature).toBeDefined();
  });

  it('damage-choice: emits no expansion when the decision is missing', () => {
    useZealotDamageChoiceFixture();
    const subclassKey = createChoiceKey('subclass', 'class', 'barbarian', 0);
    const zealotL3BuildNoDecision: CharacterBuild = {
      speciesId: 'human' as SpeciesId,
      backgroundId: 'soldier' as BackgroundId,
      baseAbilities: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
      abilityMethod: 'standard-array',
      levels: [
        { classId: 'barbarian' as ClassId, classLevel: 1, hpRoll: null },
        { classId: 'barbarian' as ClassId, classLevel: 2, hpRoll: 7 },
        { classId: 'barbarian' as ClassId, classLevel: 3, hpRoll: 7 },
      ],
      choices: {
        [subclassKey]: { type: 'subclass' as const, subclassId: 'zealot' as SubclassId },
      },
      feats: [],
      activeItems: [],
    };
    const { bundles } = collectBundles(zealotL3BuildNoDecision);
    const radiantFeature = bundles
      .flatMap((b) => b.grants)
      .find((g) => g.type === 'feature' && g.feature.id === 'zealot-divine-fury-radiant');
    const necroticFeature = bundles
      .flatMap((b) => b.grants)
      .find((g) => g.type === 'feature' && g.feature.id === 'zealot-divine-fury-necrotic');
    expect(radiantFeature).toBeUndefined();
    expect(necroticFeature).toBeUndefined();
  });

  it('feature-choice: cleric L1 Protector inlines the option grants (martial weapons + heavy armor)', () => {
    const featureKey = createChoiceKey('feature-choice', 'class', 'cleric', 0);
    const build: CharacterBuild = {
      speciesId: 'human' as SpeciesId,
      backgroundId: 'acolyte' as BackgroundId,
      baseAbilities: { str: 13, dex: 10, con: 14, int: 8, wis: 15, cha: 12 },
      abilityMethod: 'standard-array',
      levels: [{ classId: 'cleric' as ClassId, classLevel: 1, hpRoll: null }],
      choices: {
        [featureKey]: { type: 'feature-choice' as const, optionId: 'protector' },
      },
      feats: [],
      activeItems: [],
    };
    const { bundles } = collectBundles(build);
    const allGrants = bundles.flatMap((b) => b.grants);
    const protectorFeature = allGrants.find(
      (g) => g.type === 'feature' && g.feature.id === 'cleric-divine-order-protector'
    );
    expect(protectorFeature).toBeDefined();
    const martialWeapon = allGrants.find(
      (g) => g.type === 'proficiency' && g.category === 'weapon' && g.id === 'martial'
    );
    expect(martialWeapon).toBeDefined();
    const heavyArmor = allGrants.find((g) => g.type === 'proficiency' && g.category === 'armor' && g.id === 'heavy');
    expect(heavyArmor).toBeDefined();
  });

  it('feature-choice: cleric L1 Thaumaturge inlines only the variant feature (no extra grants today)', () => {
    const featureKey = createChoiceKey('feature-choice', 'class', 'cleric', 0);
    const build: CharacterBuild = {
      speciesId: 'human' as SpeciesId,
      backgroundId: 'acolyte' as BackgroundId,
      baseAbilities: { str: 13, dex: 10, con: 14, int: 8, wis: 15, cha: 12 },
      abilityMethod: 'standard-array',
      levels: [{ classId: 'cleric' as ClassId, classLevel: 1, hpRoll: null }],
      choices: {
        [featureKey]: { type: 'feature-choice' as const, optionId: 'thaumaturge' },
      },
      feats: [],
      activeItems: [],
    };
    const { bundles } = collectBundles(build);
    const allGrants = bundles.flatMap((b) => b.grants);
    const thaumaturgeFeature = allGrants.find(
      (g) => g.type === 'feature' && g.feature.id === 'cleric-divine-order-thaumaturge'
    );
    expect(thaumaturgeFeature).toBeDefined();
    const protectorFeature = allGrants.find(
      (g) => g.type === 'feature' && g.feature.id === 'cleric-divine-order-protector'
    );
    expect(protectorFeature).toBeUndefined();
  });

  it('feature-choice: emits no expansion when the decision is missing', () => {
    const build: CharacterBuild = {
      speciesId: 'human' as SpeciesId,
      backgroundId: 'acolyte' as BackgroundId,
      baseAbilities: { str: 13, dex: 10, con: 14, int: 8, wis: 15, cha: 12 },
      abilityMethod: 'standard-array',
      levels: [{ classId: 'cleric' as ClassId, classLevel: 1, hpRoll: null }],
      choices: {},
      feats: [],
      activeItems: [],
    };
    const { bundles, warnings } = collectBundles(build);
    const allGrants = bundles.flatMap((b) => b.grants);
    expect(
      allGrants.find((g) => g.type === 'feature' && g.feature.id === 'cleric-divine-order-protector')
    ).toBeUndefined();
    expect(
      allGrants.find((g) => g.type === 'feature' && g.feature.id === 'cleric-divine-order-thaumaturge')
    ).toBeUndefined();
    expect(warnings).toHaveLength(0);
  });

  it('feature-choice: an unknown option id grants nothing and leaves the choice pending, with no warning', () => {
    const featureKey = createChoiceKey('feature-choice', 'class', 'cleric', 0);
    const build: CharacterBuild = {
      speciesId: 'human' as SpeciesId,
      backgroundId: 'acolyte' as BackgroundId,
      baseAbilities: { str: 13, dex: 10, con: 14, int: 8, wis: 15, cha: 12 },
      abilityMethod: 'standard-array',
      levels: [{ classId: 'cleric' as ClassId, classLevel: 1, hpRoll: null }],
      choices: {
        [featureKey]: { type: 'feature-choice' as const, optionId: 'unknown-option' },
      },
      feats: [],
      activeItems: [],
    };
    const { bundles, warnings } = collectBundles(build);
    const allGrants = bundles.flatMap((b) => b.grants);
    expect(
      allGrants.find((g) => g.type === 'feature' && g.feature.id === 'cleric-divine-order-protector')
    ).toBeUndefined();
    expect(warnings.some((w) => w.includes('unknown-option'))).toBe(false);
    const result = resolveCharacter({
      baseAbilities: build.baseAbilities,
      level: 1,
      bundles,
      choices: build.choices,
      levels: build.levels,
    });
    expect(result.pendingChoices.some((c) => c.choiceKey === featureKey)).toBe(true);
  });

  it('damage-choice: ignores decisions for damage types outside the grant.from list', () => {
    useZealotDamageChoiceFixture();
    const subclassKey = createChoiceKey('subclass', 'class', 'barbarian', 0);
    const damageKey = createChoiceKey('damage-choice', 'class', 'barbarian', 0);
    const zealotL3BuildInvalid: CharacterBuild = {
      speciesId: 'human' as SpeciesId,
      backgroundId: 'soldier' as BackgroundId,
      baseAbilities: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
      abilityMethod: 'standard-array',
      levels: [
        { classId: 'barbarian' as ClassId, classLevel: 1, hpRoll: null },
        { classId: 'barbarian' as ClassId, classLevel: 2, hpRoll: 7 },
        { classId: 'barbarian' as ClassId, classLevel: 3, hpRoll: 7 },
      ],
      choices: {
        [subclassKey]: { type: 'subclass' as const, subclassId: 'zealot' as SubclassId },
        [damageKey]: { type: 'damage-choice' as const, damageTypes: ['fire'] as const },
      },
      feats: [],
      activeItems: [],
    };
    const { bundles } = collectBundles(zealotL3BuildInvalid);
    const fireFeature = bundles
      .flatMap((b) => b.grants)
      .find((g) => g.type === 'feature' && g.feature.id === 'zealot-divine-fury-fire');
    expect(fireFeature).toBeUndefined();
  });

  it('feature-choice: druid L1 Warden inlines the option grants (martial weapons + medium armor)', () => {
    const druidL1Key = createChoiceKey('feature-choice', 'class', 'druid', 0);
    const build: CharacterBuild = {
      speciesId: 'human' as SpeciesId,
      backgroundId: 'acolyte' as BackgroundId,
      baseAbilities: { str: 13, dex: 10, con: 14, int: 8, wis: 15, cha: 12 },
      abilityMethod: 'standard-array',
      levels: [{ classId: 'druid' as ClassId, classLevel: 1, hpRoll: null }],
      choices: {
        [druidL1Key]: { type: 'feature-choice' as const, optionId: 'warden' },
      },
      feats: [],
      activeItems: [],
    };
    const { bundles } = collectBundles(build);
    const allGrants = bundles.flatMap((b) => b.grants);
    const wardenFeature = allGrants.find((g) => g.type === 'feature' && g.feature.id === 'druid-primal-order-warden');
    expect(wardenFeature).toBeDefined();
    const martialWeapon = allGrants.find(
      (g) => g.type === 'proficiency' && g.category === 'weapon' && g.id === 'martial'
    );
    expect(martialWeapon).toBeDefined();
    const mediumArmor = allGrants.find((g) => g.type === 'proficiency' && g.category === 'armor' && g.id === 'medium');
    expect(mediumArmor).toBeDefined();
  });

  it('feature-choice: druid L1 Magician inlines only the variant feature (no extra grants today)', () => {
    const druidL1Key = createChoiceKey('feature-choice', 'class', 'druid', 0);
    const build: CharacterBuild = {
      speciesId: 'human' as SpeciesId,
      backgroundId: 'acolyte' as BackgroundId,
      baseAbilities: { str: 13, dex: 10, con: 14, int: 8, wis: 15, cha: 12 },
      abilityMethod: 'standard-array',
      levels: [{ classId: 'druid' as ClassId, classLevel: 1, hpRoll: null }],
      choices: {
        [druidL1Key]: { type: 'feature-choice' as const, optionId: 'magician' },
      },
      feats: [],
      activeItems: [],
    };
    const { bundles } = collectBundles(build);
    const allGrants = bundles.flatMap((b) => b.grants);
    const magicianFeature = allGrants.find(
      (g) => g.type === 'feature' && g.feature.id === 'druid-primal-order-magician'
    );
    expect(magicianFeature).toBeDefined();
    const martialWeapon = allGrants.find(
      (g) => g.type === 'proficiency' && g.category === 'weapon' && g.id === 'martial'
    );
    expect(martialWeapon).toBeUndefined();
    const mediumArmor = allGrants.find((g) => g.type === 'proficiency' && g.category === 'armor' && g.id === 'medium');
    expect(mediumArmor).toBeUndefined();
    const wardenFeature = allGrants.find((g) => g.type === 'feature' && g.feature.id === 'druid-primal-order-warden');
    expect(wardenFeature).toBeUndefined();
  });
});

describe('Magic Initiate pipeline integration (acolyte → cleric spells)', () => {
  const acolyte1Build: CharacterBuild = {
    speciesId: 'human' as SpeciesId,
    backgroundId: 'acolyte' as BackgroundId,
    baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 15, cha: 12 },
    abilityMethod: 'standard-array',
    levels: [{ classId: 'cleric' as ClassId, classLevel: 1, hpRoll: null }],
    choices: {},
    feats: [],
    activeItems: [],
  };

  it('collectBundles → resolveCharacter: feat-magic-initiate-cleric resolves exactly once in features', () => {
    const { bundles, warnings, expandedFeats } = collectBundles(acolyte1Build);
    const result = resolveCharacter({
      baseAbilities: acolyte1Build.baseAbilities,
      level: acolyte1Build.levels.length,
      bundles,
      choices: acolyte1Build.choices,
      levels: acolyte1Build.levels,
      expandedFeats,
    });
    const clericInitiateFeatures = result.features.filter((f) => f.feature.id === 'feat-magic-initiate-cleric');
    expect(
      clericInitiateFeatures,
      'feat-magic-initiate-cleric should resolve exactly once (no double-grant)'
    ).toHaveLength(1);
    // No pending choice for magic-initiate (direct feature, no user selection needed)
    const magicInitiateChoice = result.pendingChoices.find(
      (c) => 'key' in c && String(c.key).includes('magic-initiate')
    );
    expect(magicInitiateChoice, 'no pending magic-initiate choice should exist').toBeUndefined();
    // No warnings about background feat expansion
    expect(warnings.some((w) => w.includes('magic-initiate'))).toBe(false);
  });
});

describe('feat-origin feature-choice pipeline (build.feats: magic-initiate)', () => {
  // Use soldier background (grants savage-attacker feat) — no magic-initiate collision.
  // Acolyte/guide/sage grant feat-magic-initiate-cleric/druid/wizard as a *direct feature* (PR #177),
  // so using them here would create a second feat-magic-initiate-cleric from two sources.
  const magicInitiateKey = createChoiceKey('feature-choice', 'feat', 'magic-initiate', 0);

  const buildWithDecision: CharacterBuild = {
    speciesId: 'human' as SpeciesId,
    backgroundId: 'soldier' as BackgroundId,
    baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    abilityMethod: 'standard-array',
    levels: [{ classId: 'fighter' as ClassId, classLevel: 1, hpRoll: null }],
    choices: {
      [magicInitiateKey]: { type: 'feature-choice' as const, optionId: 'cleric' },
    },
    feats: ['magic-initiate' as FeatId],
    activeItems: [],
  };

  const buildWithoutDecision: CharacterBuild = {
    ...buildWithDecision,
    choices: {},
  };

  it('with decision: feat-magic-initiate-cleric appears exactly once in resolved features', () => {
    const { bundles, expandedFeats } = collectBundles(buildWithDecision);
    const result = resolveCharacter({
      baseAbilities: buildWithDecision.baseAbilities,
      level: buildWithDecision.levels.length,
      bundles,
      choices: buildWithDecision.choices,
      levels: buildWithDecision.levels,
      expandedFeats,
    });
    const clericFeatures = result.features.filter((f) => f.feature.id === 'feat-magic-initiate-cleric');
    expect(clericFeatures, 'feat-magic-initiate-cleric should appear exactly once').toHaveLength(1);
    // The list is chosen, so the list picker is done; the spellcasting ability and the Cleric
    // spell picks are now pending.
    const pendingMagicInitiate = result.pendingChoices.filter(
      (c) => 'choiceKey' in c && String(c.choiceKey).includes('magic-initiate')
    );
    expect(pendingMagicInitiate.map((c) => c.choiceKey)).toEqual([
      createChoiceKey('feature-choice', 'feat', 'magic-initiate', 1),
      createChoiceKey('spell-choice', 'feat', 'magic-initiate', 0),
      createChoiceKey('spell-choice', 'feat', 'magic-initiate', 1),
    ]);
  });

  it('with list, ability and spells chosen: the cantrips and level 1 spell reach the sheet and nothing is pending', () => {
    const build: CharacterBuild = {
      ...buildWithDecision,
      choices: {
        ...buildWithDecision.choices,
        [createChoiceKey('feature-choice', 'feat', 'magic-initiate', 1)]: {
          type: 'feature-choice' as const,
          optionId: 'wis',
        },
        [createChoiceKey('spell-choice', 'feat', 'magic-initiate', 0)]: {
          type: 'spell-choice' as const,
          spellIds: ['guidance', 'sacred-flame'] as SpellId[],
        },
        [createChoiceKey('spell-choice', 'feat', 'magic-initiate', 1)]: {
          type: 'spell-choice' as const,
          spellIds: ['bless'] as SpellId[],
        },
      },
    };
    const { bundles, expandedFeats, warnings } = collectBundles(build);
    expect(warnings).toEqual([]);
    const result = resolveCharacter({
      baseAbilities: build.baseAbilities,
      level: build.levels.length,
      bundles,
      choices: build.choices,
      levels: build.levels,
      expandedFeats,
    });
    expect(result.spellcasting?.cantrips).toEqual(['guidance', 'sacred-flame']);
    expect(result.spellcasting?.alwaysPreparedSpells).toEqual(['bless']);
    // The always-prepared pick doesn't count toward a known-spells target
    expect(result.spellcasting?.spellsKnown).toEqual([]);
    expect(result.spellcasting?.cantripsKnown).toBe(2);
    // The chosen ability gives these spells their own DC and attack bonus
    expect(result.spellcasting?.featCasting).toEqual([
      expect.objectContaining({ origin: 'feat', sourceId: 'magic-initiate', ability: 'wis' }),
    ]);
    expect(result.pendingChoices.filter((c) => String(c.choiceKey).includes('magic-initiate'))).toEqual([]);
  });

  it('without decision: a pending feature-choice for magic-initiate is emitted', () => {
    const { bundles, expandedFeats } = collectBundles(buildWithoutDecision);
    const result = resolveCharacter({
      baseAbilities: buildWithoutDecision.baseAbilities,
      level: buildWithoutDecision.levels.length,
      bundles,
      choices: buildWithoutDecision.choices,
      levels: buildWithoutDecision.levels,
      expandedFeats,
    });
    const pendingMagicInitiate = result.pendingChoices.find(
      (c) => c.type === 'feature-choice' && String(c.choiceKey).includes('magic-initiate')
    );
    expect(pendingMagicInitiate, 'pending feature-choice for magic-initiate should be emitted').toBeDefined();
    expect(pendingMagicInitiate?.type).toBe('feature-choice');
  });

  it('with decision: no origin-mismatch warning fires for a resolved feat-origin choice', () => {
    const { warnings } = collectBundles(buildWithDecision);
    const originMismatch = warnings.find((w) => w.includes('non-class origin') && w.includes('feat'));
    expect(originMismatch, 'no origin-mismatch warning for resolved feat-origin feature-choice').toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Human feat-choice (Versatile) pipeline
// ---------------------------------------------------------------------------

describe('Human feat-choice (Versatile) pipeline', () => {
  const featChoiceKey = createChoiceKey('feat-choice', 'species', 'human', 0);

  const humanBaseL1: CharacterBuild = {
    speciesId: 'human' as SpeciesId,
    backgroundId: null,
    baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    abilityMethod: 'standard-array',
    levels: [{ classId: 'fighter' as ClassId, classLevel: 1, hpRoll: null }],
    choices: {},
    feats: [],
    activeItems: [],
  };

  it('(a) Human with no decision emits a feat-choice pending (category origin, source.origin species)', () => {
    const { bundles, expandedFeats } = collectBundles(humanBaseL1);
    const result = resolveCharacter({
      baseAbilities: humanBaseL1.baseAbilities,
      level: 1,
      bundles,
      choices: humanBaseL1.choices,
      levels: humanBaseL1.levels,
      expandedFeats,
    });
    const pending = result.pendingChoices.filter((c) => c.type === 'feat-choice' && c.source.origin === 'species');
    expect(pending).toHaveLength(1);
    expect(pending[0].type).toBe('feat-choice');
    if (pending[0].type === 'feat-choice') {
      expect(pending[0].category).toBe('origin');
      expect(pending[0].source.origin).toBe('species');
    }
  });

  it('(b) Human + Skilled decided: no feat-choice pending; a skill-choice pending with source.origin feat is emitted (count 3)', () => {
    const buildWithSkilled: CharacterBuild = {
      ...humanBaseL1,
      choices: {
        [featChoiceKey]: { type: 'feat-choice' as const, featId: 'skilled' as FeatId },
      },
    };
    const { bundles, expandedFeats } = collectBundles(buildWithSkilled);
    const result = resolveCharacter({
      baseAbilities: buildWithSkilled.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithSkilled.choices,
      levels: buildWithSkilled.levels,
      expandedFeats,
    });
    // No pending feat-choice
    expect(result.pendingChoices.filter((c) => c.type === 'feat-choice')).toHaveLength(0);
    // A skill-choice pending with source.origin feat is emitted
    const skillPending = result.pendingChoices.filter((c) => c.type === 'skill-choice' && c.source.origin === 'feat');
    expect(skillPending).toHaveLength(1);
    if (skillPending[0].type === 'skill-choice') {
      expect(skillPending[0].count).toBe(3);
    }
  });

  it('(c) Human + Tough decided: resolved hitPoints.max includes +2 per level', () => {
    const buildWithTough: CharacterBuild = {
      ...humanBaseL1,
      choices: {
        [featChoiceKey]: { type: 'feat-choice' as const, featId: 'tough' as FeatId },
      },
    };
    const { bundles, expandedFeats } = collectBundles(buildWithTough);
    const result = resolveCharacter({
      baseAbilities: buildWithTough.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithTough.choices,
      levels: buildWithTough.levels,
      expandedFeats,
    });
    // CON is 10 → modifier 0, Fighter hit die 10, L1 HP = 10 + 0 con + 2 tough = 12
    // Without Tough: 10 + 0 = 10
    expect(result.hitPoints.max).toBe(12);
  });

  it('(c2) HP dedupe regression: Human + Farmer background (grants tough) + Versatile=tough → hp-bonus applied once, not twice', () => {
    // Farmer background expands tough via the embedded-feat pass.
    // Versatile feat-choice also picks tough — should be skipped (already expanded).
    // CON 10 → mod 0, Fighter d10 L1 → base 10 + 2 tough = 12 (not 14).
    const buildWithFarmerAndTough: CharacterBuild = {
      ...humanBaseL1,
      backgroundId: 'farmer' as BackgroundId,
      choices: {
        [featChoiceKey]: { type: 'feat-choice' as const, featId: 'tough' as FeatId },
      },
    };
    const { bundles, expandedFeats } = collectBundles(buildWithFarmerAndTough);
    const result = resolveCharacter({
      baseAbilities: buildWithFarmerAndTough.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithFarmerAndTough.choices,
      levels: buildWithFarmerAndTough.levels,
      expandedFeats,
    });
    expect(result.hitPoints.max).toBe(12);
  });

  it('(d) Human + Crafter decided: a tool-choice pending with source.origin feat is emitted', () => {
    const buildWithCrafter: CharacterBuild = {
      ...humanBaseL1,
      choices: {
        [featChoiceKey]: { type: 'feat-choice' as const, featId: 'crafter' as FeatId },
      },
    };
    const { bundles, expandedFeats } = collectBundles(buildWithCrafter);
    const result = resolveCharacter({
      baseAbilities: buildWithCrafter.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithCrafter.choices,
      levels: buildWithCrafter.levels,
      expandedFeats,
    });
    const toolPending = result.pendingChoices.filter((c) => c.type === 'tool-choice' && c.source.origin === 'feat');
    expect(toolPending).toHaveLength(1);
    if (toolPending[0].type === 'tool-choice') {
      expect(toolPending[0].count).toBe(3);
    }
  });

  it('(e) Human + Magic Initiate decided: a feature-choice pending with source.origin feat is emitted', () => {
    const buildWithMagicInitiate: CharacterBuild = {
      ...humanBaseL1,
      choices: {
        [featChoiceKey]: { type: 'feat-choice' as const, featId: 'magic-initiate' as FeatId },
      },
    };
    const { bundles, expandedFeats } = collectBundles(buildWithMagicInitiate);
    const result = resolveCharacter({
      baseAbilities: buildWithMagicInitiate.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithMagicInitiate.choices,
      levels: buildWithMagicInitiate.levels,
      expandedFeats,
    });
    const featureChoicePending = result.pendingChoices.filter(
      (c) => c.type === 'feature-choice' && c.source.origin === 'feat'
    );
    // The spell list and the spellcasting ability
    expect(featureChoicePending.map((c) => c.choiceKey)).toEqual([
      createChoiceKey('feature-choice', 'feat', 'magic-initiate', 0),
      createChoiceKey('feature-choice', 'feat', 'magic-initiate', 1),
    ]);
  });

  it('(f) feat-choice→skill END-TO-END: Human + Versatile=skilled + 3 skills decided → skill proficiencies with source.origin feat', () => {
    const skillChoiceKey = createChoiceKey('skill-choice', 'feat', 'skilled', 0);
    const buildWithSkilledDecided: CharacterBuild = {
      ...humanBaseL1,
      choices: {
        [featChoiceKey]: { type: 'feat-choice' as const, featId: 'skilled' as FeatId },
        [skillChoiceKey]: { type: 'skill-choice' as const, skills: ['arcana', 'history', 'nature'] as const },
      },
    };
    const { bundles, expandedFeats } = collectBundles(buildWithSkilledDecided);
    const result = resolveCharacter({
      baseAbilities: buildWithSkilledDecided.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithSkilledDecided.choices,
      levels: buildWithSkilledDecided.levels,
      expandedFeats,
    });
    // All 3 picked skills must be proficient with at least one source from feat origin
    for (const skillId of ['arcana', 'history', 'nature'] as const) {
      const skill = result.skills[skillId];
      expect(skill.proficient, `${skillId} should be proficient`).toBe(true);
      expect(
        skill.sources.some((s) => s.origin === 'feat'),
        `${skillId} source should include feat origin`
      ).toBe(true);
    }
    // No pending feat-choice or skill-choice from feat
    expect(result.pendingChoices.filter((c) => c.type === 'feat-choice')).toHaveLength(0);
    expect(result.pendingChoices.filter((c) => c.type === 'skill-choice' && c.source.origin === 'feat')).toHaveLength(
      0
    );
  });

  it('(g) Magic Initiate finalize-ready: Human + Versatile=magic-initiate + class decision cleric → no feature-choice or feat-choice pending', () => {
    const magicInitiateFeatureChoiceKey = createChoiceKey('feature-choice', 'feat', 'magic-initiate', 0);
    const buildWithMagicInitiateDecided: CharacterBuild = {
      ...humanBaseL1,
      choices: {
        [featChoiceKey]: { type: 'feat-choice' as const, featId: 'magic-initiate' as FeatId },
        [magicInitiateFeatureChoiceKey]: { type: 'feature-choice' as const, optionId: 'cleric' },
        [createChoiceKey('feature-choice', 'feat', 'magic-initiate', 1)]: {
          type: 'feature-choice' as const,
          optionId: 'cha',
        },
      },
    };
    const { bundles, expandedFeats } = collectBundles(buildWithMagicInitiateDecided);
    const result = resolveCharacter({
      baseAbilities: buildWithMagicInitiateDecided.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithMagicInitiateDecided.choices,
      levels: buildWithMagicInitiateDecided.levels,
      expandedFeats,
    });
    const remainingFeatOrFeatureChoices = result.pendingChoices.filter(
      (c) => c.type === 'feat-choice' || c.type === 'feature-choice'
    );
    expect(
      remainingFeatOrFeatureChoices,
      'build with magic-initiate fully decided should have no pending feat-choice or feature-choice'
    ).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// feat-choice invalid decision (Fix 6)
// ---------------------------------------------------------------------------

describe('feat-choice decision with unknown featId', () => {
  it('an unresolvable featId does not throw, warn, or apply — the feat-choice stays pending', () => {
    const featChoiceKey = createChoiceKey('feat-choice', 'species', 'human', 0);
    const buildWithBadFeat: CharacterBuild = {
      speciesId: 'human' as SpeciesId,
      backgroundId: null,
      baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      abilityMethod: 'standard-array',
      levels: [{ classId: 'fighter' as ClassId, classLevel: 1, hpRoll: null }],
      choices: {
        [featChoiceKey]: { type: 'feat-choice' as const, featId: 'nonexistent-feat' as FeatId },
      },
      feats: [],
      activeItems: [],
    };
    let result: ReturnType<typeof collectBundles>;
    expect(() => {
      result = collectBundles(buildWithBadFeat);
    }).not.toThrow();
    expect(result!.warnings.some((w) => w.includes('nonexistent-feat'))).toBe(false);
    const resolved = resolveCharacter({
      baseAbilities: buildWithBadFeat.baseAbilities,
      level: 1,
      bundles: result!.bundles,
      choices: buildWithBadFeat.choices,
      levels: buildWithBadFeat.levels,
    });
    expect(resolved.pendingChoices.some((c) => c.choiceKey === featChoiceKey)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Single-pass safety invariant
// ---------------------------------------------------------------------------
// collectBundles expands feature-choice options in a single pass (not a fixpoint).
// This means any option grant of type 'feat', 'lineage-choice', or 'feature-choice'
// would be silently dropped. The invariant test below iterates every feature-choice
// grant across ALL sources and asserts no option contains such a grant.
// If this test goes red, promote the expansion to a fixpoint loop before merging.

describe('feature-choice single-pass safety invariant', () => {
  it('no feature-choice option grant has type feat, lineage-choice, or feature-choice across all sources', () => {
    const FORBIDDEN_GRANT_TYPES = new Set(['feat', 'lineage-choice', 'feature-choice']);

    // Collect all feature-choice grants from every source collection.
    // Classes: levels[].grants; Subclasses: features[].grants; others: .grants
    const violations: string[] = [];

    function checkGrants(sourceLabel: string, grants: readonly { type: string }[]) {
      for (const grant of grants) {
        if (grant.type === 'feature-choice') {
          const fcGrant = grant as {
            type: 'feature-choice';
            options: readonly { optionId: string; grants: readonly { type: string }[] }[];
            key: string;
          };
          for (const option of fcGrant.options) {
            for (const optionGrant of option.grants) {
              if (FORBIDDEN_GRANT_TYPES.has(optionGrant.type)) {
                violations.push(
                  `${sourceLabel} feature-choice key="${String(fcGrant.key)}" option="${option.optionId}" has forbidden grant type "${optionGrant.type}"`
                );
              }
            }
          }
        }
      }
    }

    for (const source of SPECIES_SOURCES) {
      checkGrants(`species:${source.id}`, source.grants);
    }

    for (const source of CLASS_SOURCES) {
      for (const [i, level] of source.levels.entries()) {
        checkGrants(`class:${source.id}:level${i + 1}`, level.grants);
      }
    }

    for (const [subclassId, source] of Object.entries(SUBCLASS_SOURCES)) {
      for (const feature of source.features) {
        checkGrants(`subclass:${subclassId}:classLevel${feature.classLevel}`, feature.grants);
      }
    }

    for (const source of BACKGROUND_SOURCES) {
      checkGrants(`background:${source.id}`, source.grants);
    }

    for (const source of FEAT_SOURCES) {
      checkGrants(`feat:${source.id}`, source.grants);
    }

    expect(
      violations,
      'feature-choice option grants must not contain feat, lineage-choice, or feature-choice — ' +
        'collectBundles expands options in a single pass and would silently drop these. ' +
        'Promote to a fixpoint loop before adding such an option.'
    ).toHaveLength(0);
  });
});

describe('spell-choice validation in collectBundles', () => {
  const druidL1Build: CharacterBuild = {
    speciesId: 'human' as SpeciesId,
    backgroundId: null,
    baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 14, cha: 10 },
    abilityMethod: 'standard-array',
    levels: [{ classId: 'druid' as ClassId, classLevel: 1, hpRoll: null }],
    choices: {},
    feats: [],
    activeItems: [],
  };

  it('invalid spellId emits a warning and is absent from resolved cantrips', () => {
    const choiceKey = createChoiceKey('spell-choice', 'class', 'druid', 0);
    const buildWithInvalid: CharacterBuild = {
      ...druidL1Build,
      choices: {
        [choiceKey]: {
          type: 'spell-choice',
          spellIds: ['druidcraft', 'fireball'] as readonly SpellId[],
        },
      } as Readonly<Record<ChoiceKey, ChoiceDecision>>,
    };

    const { bundles, warnings, expandedFeats } = collectBundles(buildWithInvalid);
    expect(warnings.some((w) => w.includes('fireball'))).toBe(true);

    const resolved = resolveCharacter({
      baseAbilities: buildWithInvalid.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithInvalid.choices,
      expandedFeats,
    });
    expect(resolved.spellcasting?.cantrips).toContain('druidcraft');
    expect(resolved.spellcasting?.cantrips).not.toContain('fireball');
  });

  it('valid spellIds still resolve normally when mixed with an invalid id', () => {
    const choiceKey = createChoiceKey('spell-choice', 'class', 'druid', 0);
    const buildWithMixed: CharacterBuild = {
      ...druidL1Build,
      choices: {
        [choiceKey]: {
          type: 'spell-choice',
          spellIds: ['guidance', 'fireball'] as readonly SpellId[],
        },
      } as Readonly<Record<ChoiceKey, ChoiceDecision>>,
    };

    const { bundles, warnings, expandedFeats } = collectBundles(buildWithMixed);
    expect(warnings.some((w) => w.includes('fireball'))).toBe(true);

    const resolved = resolveCharacter({
      baseAbilities: buildWithMixed.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithMixed.choices,
      expandedFeats,
    });
    expect(resolved.spellcasting?.cantrips).toContain('guidance');
    expect(resolved.spellcasting?.cantrips).not.toContain('fireball');
  });
});

describe('spell-choice duplicate-id gate (resolver)', () => {
  const druidL1Build: CharacterBuild = {
    speciesId: 'human' as SpeciesId,
    backgroundId: null,
    baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 14, cha: 10 },
    abilityMethod: 'standard-array',
    levels: [{ classId: 'druid' as ClassId, classLevel: 1, hpRoll: null }],
    choices: {},
    feats: [],
    activeItems: [],
  };

  it('two duplicate spellIds with count=2 still emits spell-choice pending', () => {
    const choiceKey = createChoiceKey('spell-choice', 'class', 'druid', 0);
    const buildWithDupes: CharacterBuild = {
      ...druidL1Build,
      choices: {
        [choiceKey]: {
          type: 'spell-choice',
          spellIds: ['guidance', 'guidance'] as readonly SpellId[],
        },
      } as Readonly<Record<ChoiceKey, ChoiceDecision>>,
    };

    const { bundles, expandedFeats } = collectBundles(buildWithDupes);
    const resolved = resolveCharacter({
      baseAbilities: buildWithDupes.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithDupes.choices,
      expandedFeats,
    });

    const spellChoicePending = resolved.pendingChoices.filter((c) => c.type === 'spell-choice');
    expect(spellChoicePending.length).toBe(1);
  });
});

describe('Druid L1 cantrip spell-choice (end-to-end)', () => {
  const druidL1Build: CharacterBuild = {
    speciesId: 'human' as SpeciesId,
    backgroundId: null,
    baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 14, cha: 10 },
    abilityMethod: 'standard-array',
    levels: [{ classId: 'druid' as ClassId, classLevel: 1, hpRoll: null }],
    choices: {},
    feats: [],
    activeItems: [],
  };

  it('no decision → pendingChoices includes a spell-choice with count=2, spellList=druid, spellLevel=0', () => {
    const { bundles, expandedFeats } = collectBundles(druidL1Build);
    const resolved = resolveCharacter({
      baseAbilities: druidL1Build.baseAbilities,
      level: 1,
      bundles,
      choices: {},
      expandedFeats,
    });
    const spellChoicePending = resolved.pendingChoices.filter((c) => c.type === 'spell-choice');
    expect(spellChoicePending.length).toBe(1);
    const pending = spellChoicePending[0];
    if (pending.type === 'spell-choice') {
      expect(pending.count).toBe(2);
      expect(pending.spellList).toBe('druid');
      expect(pending.spellLevel).toBe(0);
    }
  });

  it('with 2 cantrip decisions → resolved.spellcasting.cantrips contains those 2, no spell-choice pending', () => {
    const choiceKey = createChoiceKey('spell-choice', 'class', 'druid', 0);
    const spellDecision: ChoiceDecision = {
      type: 'spell-choice',
      spellIds: ['druidcraft', 'thorn-whip'] as readonly SpellId[],
    };
    const buildWithDecision: CharacterBuild = {
      ...druidL1Build,
      choices: { [choiceKey]: spellDecision } as Readonly<Record<ChoiceKey, ChoiceDecision>>,
    };

    const { bundles, expandedFeats } = collectBundles(buildWithDecision);
    const resolved = resolveCharacter({
      baseAbilities: buildWithDecision.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithDecision.choices,
      expandedFeats,
    });

    expect(resolved.spellcasting).not.toBeNull();
    expect(resolved.spellcasting!.cantrips).toContain('druidcraft');
    expect(resolved.spellcasting!.cantrips).toContain('thorn-whip');

    const spellChoicePending = resolved.pendingChoices.filter((c) => c.type === 'spell-choice');
    expect(spellChoicePending.length).toBe(0);
  });

  it('with only 1 cantrip decision → still has spell-choice pending (underfilled)', () => {
    const choiceKey = createChoiceKey('spell-choice', 'class', 'druid', 0);
    const partialDecision: ChoiceDecision = {
      type: 'spell-choice',
      spellIds: ['guidance'] as readonly SpellId[],
    };
    const buildWithPartialDecision: CharacterBuild = {
      ...druidL1Build,
      choices: { [choiceKey]: partialDecision } as Readonly<Record<ChoiceKey, ChoiceDecision>>,
    };

    const { bundles, expandedFeats } = collectBundles(buildWithPartialDecision);
    const resolved = resolveCharacter({
      baseAbilities: buildWithPartialDecision.baseAbilities,
      level: 1,
      bundles,
      choices: buildWithPartialDecision.choices,
      expandedFeats,
    });

    const spellChoicePending = resolved.pendingChoices.filter((c) => c.type === 'spell-choice');
    expect(spellChoicePending.length).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// Wildheart Barbarian — innate always-prepared spells e2e
// ---------------------------------------------------------------------------

describe('Wildheart Barbarian innate spells e2e', () => {
  const subclassKey = createChoiceKey('subclass', 'class', 'barbarian', 0);

  function makeWildheart(classLevel: number): CharacterBuild {
    const levels = Array.from({ length: classLevel }, (_, i) => ({
      classId: 'barbarian' as ClassId,
      classLevel: i + 1,
      hpRoll: i === 0 ? (null as null) : 7,
    }));
    return {
      speciesId: 'human' as SpeciesId,
      backgroundId: 'soldier' as BackgroundId,
      baseAbilities: { str: 16, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
      abilityMethod: 'standard-array',
      levels,
      choices: {
        [subclassKey]: { type: 'subclass' as const, subclassId: 'wildheart' as SubclassId },
      },
      feats: [],
      activeItems: [],
    };
  }

  it('Wildheart L3: resolved.spellcasting is non-null', () => {
    const build = makeWildheart(3);
    const { bundles, expandedFeats } = collectBundles(build);
    const result = resolveCharacter({
      baseAbilities: build.baseAbilities,
      level: 3,
      bundles,
      choices: build.choices,
      levels: build.levels,
      expandedFeats,
    });
    expect(result.spellcasting).not.toBeNull();
  });

  it('Wildheart L3: alwaysPreparedSpells contains speak-with-animals', () => {
    const build = makeWildheart(3);
    const { bundles, expandedFeats } = collectBundles(build);
    const result = resolveCharacter({
      baseAbilities: build.baseAbilities,
      level: 3,
      bundles,
      choices: build.choices,
      levels: build.levels,
      expandedFeats,
    });
    expect(result.spellcasting?.alwaysPreparedSpells).toContain('speak-with-animals');
  });

  it('Wildheart L3: ability/spellSaveDC/spellAttackBonus are null (no spellcasting grant)', () => {
    const build = makeWildheart(3);
    const { bundles, expandedFeats } = collectBundles(build);
    const result = resolveCharacter({
      baseAbilities: build.baseAbilities,
      level: 3,
      bundles,
      choices: build.choices,
      levels: build.levels,
      expandedFeats,
    });
    expect(result.spellcasting?.ability).toBeNull();
    expect(result.spellcasting?.spellSaveDC).toBeNull();
    expect(result.spellcasting?.spellAttackBonus).toBeNull();
  });

  it('Wildheart L10: alwaysPreparedSpells contains both speak-with-animals and commune-with-nature', () => {
    const build = makeWildheart(10);
    const { bundles, expandedFeats } = collectBundles(build);
    const result = resolveCharacter({
      baseAbilities: build.baseAbilities,
      level: 10,
      bundles,
      choices: build.choices,
      levels: build.levels,
      expandedFeats,
    });
    expect(result.spellcasting?.alwaysPreparedSpells).toContain('speak-with-animals');
    expect(result.spellcasting?.alwaysPreparedSpells).toContain('commune-with-nature');
  });
});

// ---------------------------------------------------------------------------
// Warning suppression boundary — item-origin feature-choice still warns
// ---------------------------------------------------------------------------

describe('feature-choice warning suppression boundary', () => {
  it('item-origin feature-choice emits the "invisible choice" warning (suppression did not over-broaden)', () => {
    // 'item' is not a ChoiceOrigin, so we cast the key string — the runtime format is the same.
    const itemFeatureChoiceKey = 'feature-choice:item:test-magic-item:0' as ChoiceKey;
    mockItemSources.value = [
      {
        id: 'test-magic-item',
        requiresAttunement: false,
        grants: [
          {
            type: 'feature-choice',
            key: itemFeatureChoiceKey,
            options: [
              { optionId: 'option-a', featureId: 'test-feature-a', grants: [] },
              { optionId: 'option-b', featureId: 'test-feature-b', grants: [] },
            ],
          },
        ],
      },
    ];
    try {
      const build: CharacterBuild = {
        speciesId: 'human' as SpeciesId,
        backgroundId: null,
        baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        abilityMethod: 'standard-array',
        levels: [{ classId: 'fighter' as ClassId, classLevel: 1, hpRoll: null }],
        choices: {},
        feats: [],
        activeItems: ['test-magic-item'],
      };
      const { warnings } = collectBundles(build);
      expect(warnings.some((w) => w.includes('non-class origin') && w.includes('item'))).toBe(true);
    } finally {
      mockItemSources.value = null;
    }
  });
});

describe('gateGrantsByMinClassLevel (issue #189)', () => {
  const druidSubclassSource = { origin: 'subclass', id: 'circleland', classId: 'druid', level: 3 } as const;

  const bundleWith = (source: GrantBundle['source'], grants: GrantBundle['grants']): GrantBundle => ({
    source,
    grants,
  });

  it('drops a subclass spell grant whose minClassLevel exceeds the druid level', () => {
    const bundles = [
      bundleWith(druidSubclassSource, [
        { type: 'spell', spellId: 'burning-hands', alwaysPrepared: true },
        { type: 'spell', spellId: 'fireball', alwaysPrepared: true, minClassLevel: 5 },
      ]),
    ];
    const { bundles: out, warnings } = gateGrantsByMinClassLevel(bundles, new Map([['druid', 3]]));
    const spellIds = out[0].grants.filter((g) => g.type === 'spell').map((g) => g.spellId);
    expect(spellIds).toEqual(['burning-hands']); // fireball gated at druid 3
    expect(warnings).toEqual([]);
  });

  it('keeps the grant once the druid level reaches minClassLevel', () => {
    const bundles = [
      bundleWith(druidSubclassSource, [{ type: 'spell', spellId: 'fireball', alwaysPrepared: true, minClassLevel: 5 }]),
    ];
    const { bundles: out } = gateGrantsByMinClassLevel(bundles, new Map([['druid', 5]]));
    expect(out[0].grants).toHaveLength(1);
  });

  it('gates an alwaysPrepared:false (cantrip) grant the same way', () => {
    const bundles = [
      bundleWith(druidSubclassSource, [
        { type: 'spell', spellId: 'fire-bolt', alwaysPrepared: false, minClassLevel: 5 },
      ]),
    ];
    expect(gateGrantsByMinClassLevel(bundles, new Map([['druid', 3]])).bundles[0].grants).toHaveLength(0);
    expect(gateGrantsByMinClassLevel(bundles, new Map([['druid', 5]])).bundles[0].grants).toHaveLength(1);
  });

  it("gates a resistance grant the same way (Nature's Ward at druid 10)", () => {
    const bundles = [bundleWith(druidSubclassSource, [{ type: 'resistance', damageType: 'fire', minClassLevel: 10 }])];
    expect(gateGrantsByMinClassLevel(bundles, new Map([['druid', 9]])).bundles[0].grants).toHaveLength(0);
    expect(gateGrantsByMinClassLevel(bundles, new Map([['druid', 10]])).bundles[0].grants).toHaveLength(1);
  });

  it('leaves grants without minClassLevel untouched (identity-preserving)', () => {
    const bundles = [
      bundleWith(druidSubclassSource, [{ type: 'spell', spellId: 'burning-hands', alwaysPrepared: true }]),
    ];
    const { bundles: out, warnings } = gateGrantsByMinClassLevel(bundles, new Map([['druid', 1]]));
    expect(out[0]).toBe(bundles[0]); // same reference — no rebuild when nothing is filtered
    expect(warnings).toEqual([]);
  });

  it('keeps a minClassLevel grant on a non-class source and warns instead of silently dropping', () => {
    const bundles = [
      bundleWith({ origin: 'species', id: 'human' }, [
        { type: 'spell', spellId: 'fireball', alwaysPrepared: true, minClassLevel: 5 },
      ]),
    ];
    const { bundles: out, warnings } = gateGrantsByMinClassLevel(bundles, new Map([['druid', 9]]));
    expect(out[0].grants).toHaveLength(1); // kept, not dropped
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('minClassLevel');
    expect(warnings[0]).toContain('species');
  });

  it('gates on the granting class level, not another class (multiclass)', () => {
    const bundles = [
      bundleWith(druidSubclassSource, [{ type: 'spell', spellId: 'blight', alwaysPrepared: true, minClassLevel: 7 }]),
    ];
    // druid 5 / wizard 7 → druid tier 7 not yet unlocked (gate keys off druid, not wizard)
    const { bundles: out } = gateGrantsByMinClassLevel(
      bundles,
      new Map([
        ['druid', 5],
        ['wizard', 7],
      ])
    );
    expect(out[0].grants).toHaveLength(0);
  });
});

describe('repeatable feats taken more than once', () => {
  // Fighter 6 gets feat choices at levels 4 and 6 (feat-choice:class:fighter:0 and :1).
  const fighterLevels = Array.from({ length: 6 }, (_, i) => ({
    classId: 'fighter' as ClassId,
    classLevel: i + 1,
    hpRoll: null,
  }));
  const firstPick = createChoiceKey('feat-choice', 'class', 'fighter', 0);
  const secondPick = createChoiceKey('feat-choice', 'class', 'fighter', 1);
  const firstOption = createChoiceKey('feature-choice', 'feat', 'elemental-adept', 0);
  const secondOption = createChoiceKey('feature-choice', 'feat', 'elemental-adept@fighter-1', 0);

  const build: CharacterBuild = {
    ...humanFighterL1Build,
    levels: fighterLevels,
    choices: {
      [firstPick]: { type: 'feat-choice' as const, featId: 'elemental-adept' as FeatId },
      [secondPick]: { type: 'feat-choice' as const, featId: 'elemental-adept' as FeatId },
      [firstOption]: { type: 'feature-choice' as const, optionId: 'fire' },
      [secondOption]: { type: 'feature-choice' as const, optionId: 'cold' },
    },
  };

  it('each copy reads its own option, so both damage types are gained', () => {
    const { bundles, expandedFeats, warnings } = collectBundles(build);
    expect(warnings).toEqual([]);
    const result = resolveCharacter({
      baseAbilities: build.baseAbilities,
      level: build.levels.length,
      bundles,
      choices: build.choices,
      levels: build.levels,
      expandedFeats,
    });
    const featureIds = result.features.map((f) => f.feature.id);
    expect(featureIds).toContain('feat-elemental-adept-fire');
    expect(featureIds).toContain('feat-elemental-adept-cold');
  });

  it("the second copy's option is pending until picked", () => {
    const { [secondOption]: _dropped, ...rest } = build.choices;
    void _dropped;
    const partial: CharacterBuild = { ...build, choices: rest };
    const { bundles, expandedFeats } = collectBundles(partial);
    const result = resolveCharacter({
      baseAbilities: partial.baseAbilities,
      level: partial.levels.length,
      bundles,
      choices: partial.choices,
      levels: partial.levels,
      expandedFeats,
    });
    const pendingKeys = result.pendingChoices.map((c) => c.choiceKey);
    expect(pendingKeys).toContain(secondOption);
    expect(pendingKeys).not.toContain(firstOption);
  });

  it('copies are ordered by when they were taken, not by class', () => {
    // Fighter 1, Wizard 1-4 (first Elemental Adept at Wizard 4), Fighter 2-4 (second copy).
    // Bundle order groups all Fighter levels first; acquisition order must still win.
    const multiclass: CharacterBuild = {
      ...humanFighterL1Build,
      levels: [
        { classId: 'fighter' as ClassId, classLevel: 1, hpRoll: null },
        ...[1, 2, 3, 4].map((n) => ({ classId: 'wizard' as ClassId, classLevel: n, hpRoll: null })),
        ...[2, 3, 4].map((n) => ({ classId: 'fighter' as ClassId, classLevel: n, hpRoll: null })),
      ],
      choices: {
        [createChoiceKey('feat-choice', 'class', 'wizard', 0)]: {
          type: 'feat-choice' as const,
          featId: 'elemental-adept' as FeatId,
        },
        [firstPick]: { type: 'feat-choice' as const, featId: 'elemental-adept' as FeatId },
        [firstOption]: { type: 'feature-choice' as const, optionId: 'fire' },
        [createChoiceKey('feature-choice', 'feat', 'elemental-adept@fighter-0', 0)]: {
          type: 'feature-choice' as const,
          optionId: 'cold',
        },
      },
    };
    const { bundles, expandedFeats, warnings } = collectBundles(multiclass);
    expect(warnings).toEqual([]);
    const result = resolveCharacter({
      baseAbilities: multiclass.baseAbilities,
      level: multiclass.levels.length,
      bundles,
      choices: multiclass.choices,
      levels: multiclass.levels,
      expandedFeats,
    });
    const featureIds = result.features.map((f) => f.feature.id);
    expect(featureIds).toContain('feat-elemental-adept-fire');
    expect(featureIds).toContain('feat-elemental-adept-cold');
    expect(result.pendingChoices.filter((c) => c.type === 'feature-choice')).toEqual([]);
  });

  it('a second Magic Initiate copy may choose the same spellcasting ability as the first', () => {
    const miKey = (id: string, index: number) => createChoiceKey('feature-choice', 'feat', id, index);
    const twice: CharacterBuild = {
      ...humanFighterL1Build,
      levels: fighterLevels,
      choices: {
        [firstPick]: { type: 'feat-choice' as const, featId: 'magic-initiate' as FeatId },
        [secondPick]: { type: 'feat-choice' as const, featId: 'magic-initiate' as FeatId },
        [miKey('magic-initiate', 0)]: { type: 'feature-choice' as const, optionId: 'cleric' },
        [miKey('magic-initiate', 1)]: { type: 'feature-choice' as const, optionId: 'wis' },
        [miKey('magic-initiate@fighter-1', 0)]: { type: 'feature-choice' as const, optionId: 'druid' },
        [miKey('magic-initiate@fighter-1', 1)]: { type: 'feature-choice' as const, optionId: 'wis' },
      },
    };
    const { bundles, expandedFeats, warnings } = collectBundles(twice);
    expect(warnings).toEqual([]);
    const result = resolveCharacter({
      baseAbilities: twice.baseAbilities,
      level: twice.levels.length,
      bundles,
      choices: twice.choices,
      levels: twice.levels,
      expandedFeats,
    });
    const pendingKeys = result.pendingChoices.map((c) => c.choiceKey);
    expect(pendingKeys).not.toContain(miKey('magic-initiate@fighter-1', 1));
    expect(pendingKeys).not.toContain(miKey('magic-initiate', 1));
    expect(result.features.filter((f) => f.feature.id === 'feat-magic-initiate-ability-wis')).toHaveLength(1);
    expect(result.spellcasting?.featCasting.map((e) => e.ability)).toContain('wis');
  });

  it('a non-repeatable feat picked twice is applied once and the second pick is left pending', () => {
    const twice: CharacterBuild = {
      ...humanFighterL1Build,
      levels: fighterLevels,
      choices: {
        [firstPick]: { type: 'feat-choice' as const, featId: 'durable' as FeatId },
        [secondPick]: { type: 'feat-choice' as const, featId: 'durable' as FeatId },
      },
    };
    const { bundles, warnings } = collectBundles(twice);
    const durableBundles = bundles.filter((b) => b.source.origin === 'feat' && b.source.id === 'durable');
    expect(durableBundles).toHaveLength(1);
    expect(durableBundles[0].fromChoice).toBe(firstPick);
    expect(warnings.some((w) => w.includes('durable'))).toBe(false);
    const resolved = resolveCharacter({
      baseAbilities: twice.baseAbilities,
      level: twice.levels.length,
      bundles,
      choices: twice.choices,
      levels: twice.levels,
    });
    const pendingFeatKeys = resolved.pendingChoices.filter((c) => c.type === 'feat-choice').map((c) => c.choiceKey);
    expect(pendingFeatKeys).toContain(secondPick);
    expect(pendingFeatKeys).not.toContain(firstPick);
  });
});

describe('Magic Initiate list already granted by the background', () => {
  const miKey = createChoiceKey('feature-choice', 'feat', 'magic-initiate', 0);
  const pickFeat = createChoiceKey('feat-choice', 'species', 'human', 0);
  const resolve = (build: CharacterBuild) => {
    const { bundles, warnings, expandedFeats } = collectBundles(build);
    const resolved = resolveCharacter({
      baseAbilities: build.baseAbilities,
      level: build.levels.length,
      bundles,
      choices: build.choices,
      levels: build.levels,
      expandedFeats,
    });
    return { bundles, warnings, resolved };
  };
  const acolyteWithFeat = (optionId: string): CharacterBuild => ({
    ...humanFighterL1Build,
    backgroundId: 'acolyte' as BackgroundId,
    choices: {
      ...humanFighterL1Build.choices,
      [pickFeat]: { type: 'feat-choice' as const, featId: 'magic-initiate' as FeatId },
      [miKey]: { type: 'feature-choice' as const, optionId },
    },
  });

  it('does not grant the same list twice; the pick stays pending with no warning', () => {
    const { bundles, warnings, resolved } = resolve(acolyteWithFeat('cleric'));
    expect(bundles.some((b) => b.fromChoice === miKey)).toBe(false);
    expect(warnings).toEqual([]);
    expect(resolved.pendingChoices.some((c) => c.choiceKey === miKey)).toBe(true);
  });

  it('grants a different list and records which choice it came from', () => {
    const { bundles, resolved } = resolve(acolyteWithFeat('druid'));
    const expanded = bundles.find((b) => b.fromChoice === miKey);
    expect(expanded?.grants[0]).toEqual({ type: 'feature', feature: { id: 'feat-magic-initiate-druid' } });
    expect(resolved.pendingChoices.some((c) => c.choiceKey === miKey)).toBe(false);
  });
});

describe('backgrounds that grant Magic Initiate', () => {
  it.each([
    ['acolyte', 'cleric'],
    ['guide', 'druid'],
    ['sage', 'wizard'],
  ] as const)('%s: two %s cantrips and one level 1 spell are pending until picked', (backgroundId, list) => {
    const build: CharacterBuild = { ...humanFighterL1Build, backgroundId: backgroundId as BackgroundId };
    const { bundles, expandedFeats } = collectBundles(build);
    const result = resolveCharacter({
      baseAbilities: build.baseAbilities,
      level: build.levels.length,
      bundles,
      choices: build.choices,
      levels: build.levels,
      expandedFeats,
    });
    const spellPicks = result.pendingChoices.filter(
      (c) => c.type === 'spell-choice' && c.source.origin === 'background'
    );
    expect(spellPicks.map((c) => c.type === 'spell-choice' && [c.spellList, c.spellLevel, c.count])).toEqual([
      [list, 0, 2],
      [list, 1, 1],
    ]);
  });
});

import { describe, it, expect } from 'vitest';
import { getClassSource } from '@/lib/sources';
import { createChoiceKey } from '@/types/choices';
import { CLASS_SOURCES } from '@/lib/sources/classes';
import { SUBCLASS_SOURCES } from '@/lib/sources/subclasses';
import type { ClassId } from '@/lib/dnd-helpers';
import type { Grant, FeatureChoiceGrant } from '@/types/grants';
import gamedata from '@/locales/en/gamedata.json';

describe('Fighter class levels 2–10 grant structures', () => {
  const source = getClassSource('fighter' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('level 2 grants Action Surge (1 use, 2 at L17, short rest) and Tactical Mind', () => {
    const grants = source?.levels[1].grants ?? [];
    expect(grants).toContainEqual({ type: 'feature', feature: { id: 'fighter-action-surge' } });
    expect(grants).toContainEqual({ type: 'feature', feature: { id: 'fighter-tactical-mind' } });
    expect(grants).toContainEqual({
      type: 'resource-pool',
      poolId: 'action-surge',
      max: {
        mode: 'level-steps',
        classId: 'fighter',
        steps: [
          { minLevel: 2, value: 1 },
          { minLevel: 17, value: 2 },
        ],
      },
      regen: 'short-rest',
    });
  });

  it('level 3 grants a subclass choice for fighter', () => {
    const level3 = source?.levels[2];
    expect(level3?.grants).toHaveLength(1);
    const grant = level3?.grants[0];
    expect(grant?.type).toBe('subclass');
    if (grant?.type === 'subclass') {
      expect(grant.classId).toBe('fighter');
      expect(grant.key).toBe(createChoiceKey('subclass', 'class', 'fighter', 0));
    }
  });

  it('level 4 grants an ASI, a companion feat-choice, and a weapon mastery choice', () => {
    const level4 = source?.levels[3];
    // ASI + companion feat-choice + weapon-mastery-choice = 3 grants
    expect(level4?.grants).toHaveLength(3);
    const asiGrant = level4?.grants.find((g) => g.type === 'asi');
    expect(asiGrant?.type).toBe('asi');
    if (asiGrant?.type === 'asi') {
      expect(asiGrant.points).toBe(2);
      expect(asiGrant.key).toBe(createChoiceKey('asi', 'class', 'fighter', 0));
    }
    const featChoiceGrant = level4?.grants.find((g) => g.type === 'feat-choice');
    expect(featChoiceGrant?.type).toBe('feat-choice');
    if (featChoiceGrant?.type === 'feat-choice') {
      expect(featChoiceGrant.key).toBe(createChoiceKey('feat-choice', 'class', 'fighter', 0));
      expect(featChoiceGrant.category).toBe('general');
    }
    const masteryGrant = level4?.grants.find((g) => g.type === 'weapon-mastery-choice');
    expect(masteryGrant?.type).toBe('weapon-mastery-choice');
    if (masteryGrant?.type === 'weapon-mastery-choice') {
      expect(masteryGrant.count).toBe(1);
    }
  });

  it('level 5 grants Extra Attack and Tactical Shift', () => {
    expect(source?.levels[4].grants).toEqual([
      { type: 'feature', feature: { id: 'fighter-extra-attack' } },
      { type: 'feature', feature: { id: 'fighter-tactical-shift' } },
    ]);
  });

  it('level 6 grants an ASI with 2 points (index 1) and companion feat-choice', () => {
    const level6 = source?.levels[5];
    // ASI + companion feat-choice = 2 grants
    expect(level6?.grants).toHaveLength(2);
    const asiGrant = level6?.grants.find((g) => g.type === 'asi');
    expect(asiGrant?.type).toBe('asi');
    if (asiGrant?.type === 'asi') {
      expect(asiGrant.points).toBe(2);
      expect(asiGrant.key).toBe(createChoiceKey('asi', 'class', 'fighter', 1));
    }
    const featChoiceGrant = level6?.grants.find((g) => g.type === 'feat-choice');
    expect(featChoiceGrant?.type).toBe('feat-choice');
    if (featChoiceGrant?.type === 'feat-choice') {
      expect(featChoiceGrant.key).toBe(createChoiceKey('feat-choice', 'class', 'fighter', 1));
    }
  });

  it('level 7 has no class-level grants (subclass features injected separately)', () => {
    const level7 = source?.levels[6];
    expect(level7?.grants).toHaveLength(0);
  });

  it('level 8 grants an ASI with 2 points (index 2) and companion feat-choice', () => {
    const level8 = source?.levels[7];
    // ASI + companion feat-choice = 2 grants
    expect(level8?.grants).toHaveLength(2);
    const asiGrant = level8?.grants.find((g) => g.type === 'asi');
    expect(asiGrant?.type).toBe('asi');
    if (asiGrant?.type === 'asi') {
      expect(asiGrant.points).toBe(2);
      expect(asiGrant.key).toBe(createChoiceKey('asi', 'class', 'fighter', 2));
    }
    const featChoiceGrant = level8?.grants.find((g) => g.type === 'feat-choice');
    expect(featChoiceGrant?.type).toBe('feat-choice');
    if (featChoiceGrant?.type === 'feat-choice') {
      expect(featChoiceGrant.key).toBe(createChoiceKey('feat-choice', 'class', 'fighter', 2));
    }
  });

  it('level 9 grants Indomitable (1/2/3 uses at 9/13/17, long rest) and Tactical Master', () => {
    const grants = source?.levels[8].grants ?? [];
    expect(grants).toContainEqual({ type: 'feature', feature: { id: 'fighter-indomitable' } });
    expect(grants).toContainEqual({ type: 'feature', feature: { id: 'fighter-tactical-master' } });
    expect(grants.find((g) => g.type === 'resource-pool')).toMatchObject({
      poolId: 'indomitable',
      max: {
        steps: [
          { minLevel: 9, value: 1 },
          { minLevel: 13, value: 2 },
          { minLevel: 17, value: 3 },
        ],
      },
      regen: 'long-rest',
    });
  });

  it('level 10 grants a weapon mastery choice', () => {
    const level10 = source?.levels[9];
    expect(level10?.grants).toHaveLength(1);
    const grant = level10?.grants[0];
    expect(grant?.type).toBe('weapon-mastery-choice');
    if (grant?.type === 'weapon-mastery-choice') {
      expect(grant.count).toBe(1);
    }
  });

  it('level 11 grants Two Extra Attacks', () => {
    expect(source?.levels[10].grants).toEqual([{ type: 'feature', feature: { id: 'fighter-two-extra-attacks' } }]);
  });

  it('level 16 grants an ASI (index 5) and a weapon mastery choice (index 3)', () => {
    const level16 = source?.levels[15];
    expect(level16?.grants.find((g) => g.type === 'asi')?.key).toBe(createChoiceKey('asi', 'class', 'fighter', 5));
    const grant = level16?.grants.find((g) => g.type === 'weapon-mastery-choice');
    expect(grant?.type).toBe('weapon-mastery-choice');
    if (grant?.type === 'weapon-mastery-choice') {
      expect(grant.count).toBe(1);
      expect(grant.key).toBe(createChoiceKey('weapon-mastery-choice', 'class', 'fighter', 3));
    }
  });

  it('still has 20 levels total', () => {
    expect(source?.levels).toHaveLength(20);
  });
});

describe('Rogue class grant structures', () => {
  const source = getClassSource('rogue' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('has exactly 20 levels defined', () => {
    expect(source?.levels).toHaveLength(20);
  });

  it('level 1 has hit-die 8', () => {
    const hitDie = source?.levels[0].grants.find((g) => g.type === 'hit-die');
    expect(hitDie?.type).toBe('hit-die');
    if (hitDie?.type === 'hit-die') {
      expect(hitDie.die).toBe(8);
    }
  });

  it('level 1 has skill-choice grant for 4 skills', () => {
    const grant = source?.levels[0].grants.find((g) => g.type === 'proficiency-choice' && g.category === 'skill');
    expect(grant?.type).toBe('proficiency-choice');
    if (grant?.type === 'proficiency-choice' && grant.category === 'skill') {
      expect(grant.count).toBe(4);
      expect(grant.key).toBe(createChoiceKey('skill-choice', 'class', 'rogue', 0));
    }
  });

  it('level 1 has one expertise-choice grant with count 2', () => {
    const expertiseGrants = source?.levels[0].grants.filter((g) => g.type === 'expertise-choice');
    expect(expertiseGrants).toHaveLength(1);
    if (expertiseGrants?.[0]?.type === 'expertise-choice') {
      expect(expertiseGrants[0].count).toBe(2);
      expect(expertiseGrants[0].key).toBe(createChoiceKey('expertise-choice', 'class', 'rogue', 0));
      expect(expertiseGrants[0].from).toBeNull();
      expect(expertiseGrants[0].fromTools).toContain('thievestools');
    }
  });

  it('level 1 has sneak attack and thieves cant features', () => {
    const features = source?.levels[0].grants.filter((g) => g.type === 'feature');
    const featureIds = features?.map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('rogue-sneak-attack');
    expect(featureIds).toContain('rogue-thieves-cant');
  });

  it('level 1 has a weapon-mastery-choice grant with count 2', () => {
    const grant = source?.levels[0].grants.find((g) => g.type === 'weapon-mastery-choice');
    expect(grant?.type).toBe('weapon-mastery-choice');
    if (grant?.type === 'weapon-mastery-choice') {
      expect(grant.count).toBe(2);
      expect(grant.key).toBe(createChoiceKey('weapon-mastery-choice', 'class', 'rogue', 0));
    }
  });

  it('level 2 grants cunning action feature', () => {
    const grant = source?.levels[1].grants[0];
    expect(grant?.type).toBe('feature');
    if (grant?.type === 'feature') {
      expect(grant.feature.id).toBe('rogue-cunning-action');
    }
  });

  it('level 3 grants a subclass choice for rogue', () => {
    const grant = source?.levels[2].grants[0];
    expect(grant?.type).toBe('subclass');
    if (grant?.type === 'subclass') {
      expect(grant.classId).toBe('rogue');
      expect(grant.key).toBe(createChoiceKey('subclass', 'class', 'rogue', 0));
    }
  });

  it('level 4 grants an ASI with index 0', () => {
    const grant = source?.levels[3].grants[0];
    expect(grant?.type).toBe('asi');
    if (grant?.type === 'asi') {
      expect(grant.key).toBe(createChoiceKey('asi', 'class', 'rogue', 0));
      expect(grant.points).toBe(2);
    }
  });

  it('level 5 grants Cunning Strike and Uncanny Dodge', () => {
    expect(source?.levels[4].grants).toEqual([
      { type: 'feature', feature: { id: 'rogue-cunning-strike' } },
      { type: 'feature', feature: { id: 'rogue-uncanny-dodge' } },
    ]);
  });

  it('level 15 Slippery Mind adds WIS and CHA saving throw proficiency', () => {
    const grants = source?.levels[14].grants ?? [];
    expect(grants).toContainEqual({ type: 'proficiency', category: 'saving-throw', id: 'wis' });
    expect(grants).toContainEqual({ type: 'proficiency', category: 'saving-throw', id: 'cha' });
  });

  it('level 6 grants second expertise-choice (index 1)', () => {
    const grant = source?.levels[5].grants[0];
    expect(grant?.type).toBe('expertise-choice');
    if (grant?.type === 'expertise-choice') {
      expect(grant.count).toBe(2);
      expect(grant.key).toBe(createChoiceKey('expertise-choice', 'class', 'rogue', 1));
    }
  });

  it('level 7 grants evasion', () => {
    const grant = source?.levels[6].grants[0];
    expect(grant?.type).toBe('feature');
    if (grant?.type === 'feature') {
      expect(grant.feature.id).toBe('rogue-evasion');
    }
  });

  it('level 8 grants an ASI with index 1', () => {
    const grant = source?.levels[7].grants[0];
    expect(grant?.type).toBe('asi');
    if (grant?.type === 'asi') {
      expect(grant.key).toBe(createChoiceKey('asi', 'class', 'rogue', 1));
    }
  });

  it('level 9 is EMPTY_LEVEL', () => {
    expect(source?.levels[8].grants).toHaveLength(0);
  });

  it('level 10 grants an ASI with index 2', () => {
    const grant = source?.levels[9].grants[0];
    expect(grant?.type).toBe('asi');
    if (grant?.type === 'asi') {
      expect(grant.key).toBe(createChoiceKey('asi', 'class', 'rogue', 2));
    }
  });

  it('levels 12 and 16 grant ASIs (index 3, 4) with companion feat-choices', () => {
    for (const [level, index] of [
      [12, 3],
      [16, 4],
    ] as const) {
      const grants = source?.levels[level - 1].grants ?? [];
      expect(grants.find((g) => g.type === 'asi')?.key).toBe(createChoiceKey('asi', 'class', 'rogue', index));
      expect(grants.find((g) => g.type === 'feat-choice')?.key).toBe(
        createChoiceKey('feat-choice', 'class', 'rogue', index)
      );
    }
  });

  it('level 20 grants Stroke of Luck (once per short rest)', () => {
    const grant = source?.levels[19].grants.find((g) => g.type === 'feature');
    expect(grant).toMatchObject({ feature: { id: 'rogue-stroke-of-luck', usesPerRest: 'short', usesCount: 1 } });
  });

  it('level 1 has 4 bundle-choice grants', () => {
    const bundleChoices = source?.levels[0].grants.filter((g) => g.type === 'bundle-choice');
    expect(bundleChoices).toHaveLength(4);
  });

  it('level 1 bundle-choice 0 is loadout with rogue-loadout', () => {
    const grant = source?.levels[0].grants.find(
      (g) => g.type === 'bundle-choice' && g.key === createChoiceKey('bundle-choice', 'class', 'rogue', 0)
    );
    expect(grant?.type).toBe('bundle-choice');
    if (grant?.type === 'bundle-choice') {
      expect(grant.category).toBe('loadout');
      expect(grant.bundleIds).toEqual(['rogue-loadout']);
    }
  });

  it('level 1 bundle-choice 1 is melee-weapon with rapier and shortsword options', () => {
    const grant = source?.levels[0].grants.find(
      (g) => g.type === 'bundle-choice' && g.key === createChoiceKey('bundle-choice', 'class', 'rogue', 1)
    );
    expect(grant?.type).toBe('bundle-choice');
    if (grant?.type === 'bundle-choice') {
      expect(grant.category).toBe('melee-weapon');
      expect(grant.bundleIds).toEqual(['rogue-rapier', 'rogue-shortsword-melee']);
    }
  });

  it('level 1 bundle-choice 2 is ranged-weapon with shortbow-kit and shortsword options', () => {
    const grant = source?.levels[0].grants.find(
      (g) => g.type === 'bundle-choice' && g.key === createChoiceKey('bundle-choice', 'class', 'rogue', 2)
    );
    expect(grant?.type).toBe('bundle-choice');
    if (grant?.type === 'bundle-choice') {
      expect(grant.category).toBe('ranged-weapon');
      expect(grant.bundleIds).toEqual(['rogue-shortbow-kit', 'rogue-shortsword-ranged']);
    }
  });

  it('level 1 bundle-choice 3 is pack with burglar, dungeoneer, and explorer options', () => {
    const grant = source?.levels[0].grants.find(
      (g) => g.type === 'bundle-choice' && g.key === createChoiceKey('bundle-choice', 'class', 'rogue', 3)
    );
    expect(grant?.type).toBe('bundle-choice');
    if (grant?.type === 'bundle-choice') {
      expect(grant.category).toBe('pack');
      expect(grant.bundleIds).toEqual(['burglars-pack', 'dungeoneers-pack', 'explorers-pack']);
    }
  });
});

describe('CLASS_SOURCES contains all 12 classes', () => {
  it('has exactly 12 class sources', () => {
    expect(CLASS_SOURCES).toHaveLength(12);
  });

  it('contains all expected class IDs', () => {
    const ids = CLASS_SOURCES.map((c) => c.id);
    expect(ids).toContain('barbarian');
    expect(ids).toContain('bard');
    expect(ids).toContain('cleric');
    expect(ids).toContain('druid');
    expect(ids).toContain('fighter');
    expect(ids).toContain('monk');
    expect(ids).toContain('paladin');
    expect(ids).toContain('ranger');
    expect(ids).toContain('rogue');
    expect(ids).toContain('sorcerer');
    expect(ids).toContain('warlock');
    expect(ids).toContain('wizard');
  });

  it('every class has exactly 20 levels', () => {
    for (const classSource of CLASS_SOURCES) {
      expect(classSource.levels, `${classSource.id} should have 20 levels`).toHaveLength(20);
    }
  });

  it('every class has a subclass grant at level 3 (index 2)', () => {
    for (const classSource of CLASS_SOURCES) {
      const level3Grants = classSource.levels[2].grants;
      const subclassGrant = level3Grants.find((g) => g.type === 'subclass');
      expect(subclassGrant, `${classSource.id} should have a subclass grant at level 3`).toBeDefined();
      if (subclassGrant?.type === 'subclass') {
        expect(subclassGrant.classId).toBe(classSource.id);
      }
    }
  });
});

describe('Barbarian class grant structures', () => {
  const source = getClassSource('barbarian' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('has exactly 20 levels', () => {
    expect(source?.levels).toHaveLength(20);
  });

  it('level 1 has hit-die 12', () => {
    const hitDie = source?.levels[0].grants.find((g) => g.type === 'hit-die');
    expect(hitDie?.type).toBe('hit-die');
    if (hitDie?.type === 'hit-die') {
      expect(hitDie.die).toBe(12);
    }
  });

  it('level 1 has barbarian unarmored AC formula', () => {
    const acGrant = source?.levels[0].grants.find((g) => g.type === 'armor-class');
    expect(acGrant?.type).toBe('armor-class');
    if (acGrant?.type === 'armor-class') {
      expect(acGrant.calculation.mode).toBe('unarmored');
      if (acGrant.calculation.mode === 'unarmored') {
        expect(acGrant.calculation.formula).toBe('barbarian');
      }
    }
  });

  it('level 1 has rage and unarmored-defense features', () => {
    const features = source?.levels[0].grants.filter((g) => g.type === 'feature');
    const featureIds = features?.map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('barbarian-rage');
    expect(featureIds).toContain('barbarian-unarmored-defense');
  });

  it('level 3 has a subclass grant for barbarian', () => {
    const grant = source?.levels[2].grants.find((g) => g.type === 'subclass');
    expect(grant?.type).toBe('subclass');
    if (grant?.type === 'subclass') {
      expect(grant.classId).toBe('barbarian');
      expect(grant.key).toBe(createChoiceKey('subclass', 'class', 'barbarian', 0));
    }
  });

  it('level 4 has an ASI (index 0)', () => {
    const grant = source?.levels[3].grants.find((g) => g.type === 'asi');
    expect(grant?.type).toBe('asi');
    if (grant?.type === 'asi') {
      expect(grant.key).toBe(createChoiceKey('asi', 'class', 'barbarian', 0));
      expect(grant.points).toBe(2);
    }
  });

  it('level 4 has a weapon-mastery-choice grant with count 1', () => {
    const grant = source?.levels[3].grants.find((g) => g.type === 'weapon-mastery-choice');
    expect(grant?.type).toBe('weapon-mastery-choice');
    if (grant?.type === 'weapon-mastery-choice') {
      expect(grant.count).toBe(1);
      expect(grant.key).toBe(createChoiceKey('weapon-mastery-choice', 'class', 'barbarian', 1));
    }
  });

  it('level 5 has extra-attack and fast-movement features', () => {
    const featureIds = source?.levels[4].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('barbarian-extra-attack');
    expect(featureIds).toContain('barbarian-fast-movement');
  });

  it('level 10 has a weapon-mastery-choice grant with count 1', () => {
    const grant = source?.levels[9].grants.find((g) => g.type === 'weapon-mastery-choice');
    expect(grant?.type).toBe('weapon-mastery-choice');
    if (grant?.type === 'weapon-mastery-choice') {
      expect(grant.count).toBe(1);
      expect(grant.key).toBe(createChoiceKey('weapon-mastery-choice', 'class', 'barbarian', 2));
    }
  });

  it('level 20 has primal-champion feature', () => {
    const grant = source?.levels[19].grants.find((g) => g.type === 'feature');
    expect(grant?.type).toBe('feature');
    if (grant?.type === 'feature') {
      expect(grant.feature.id).toBe('barbarian-primal-champion');
    }
  });
});

describe('Bard class grant structures', () => {
  const source = getClassSource('bard' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('has exactly 20 levels', () => {
    expect(source?.levels).toHaveLength(20);
  });

  it('level 1 has hit-die 8', () => {
    const hitDie = source?.levels[0].grants.find((g) => g.type === 'hit-die');
    expect(hitDie?.type).toBe('hit-die');
    if (hitDie?.type === 'hit-die') {
      expect(hitDie.die).toBe(8);
    }
  });

  it('level 1 has spellcasting grant with cha', () => {
    const grant = source?.levels[0].grants.find((g) => g.type === 'spellcasting');
    expect(grant?.type).toBe('spellcasting');
    if (grant?.type === 'spellcasting') {
      expect(grant.ability).toBe('cha');
    }
  });

  it('level 1 has bardic-inspiration feature', () => {
    const featureIds = source?.levels[0].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('bard-bardic-inspiration');
  });

  it.each([
    [2, 0],
    [9, 1],
  ])('level %i has a 2-skill expertise-choice (index %i), SRD 5.2.1', (level, index) => {
    const grants = source?.levels[level - 1].grants ?? [];
    expect(grants).toContainEqual({
      type: 'expertise-choice',
      key: createChoiceKey('expertise-choice', 'class', 'bard', index),
      count: 2,
      from: null,
      fromTools: [],
    });
  });

  it('expertise is granted only at levels 2 and 9', () => {
    const levels = (source?.levels ?? [])
      .map((lv, i) => (lv.grants.some((g) => g.type === 'expertise-choice') ? i + 1 : null))
      .filter((l) => l != null);
    expect(levels).toEqual([2, 9]);
  });

  it('level 3 has the subclass grant', () => {
    expect(source?.levels[2].grants.find((g) => g.type === 'subclass')).toBeDefined();
  });

  it('level 1 offers the Bard starting loadout', () => {
    expect(source?.levels[0].grants).toContainEqual({
      type: 'bundle-choice',
      key: createChoiceKey('bundle-choice', 'class', 'bard', 0),
      category: 'loadout',
      bundleIds: ['bard-loadout'],
    });
  });

  it('level 4 has ASI (index 0)', () => {
    const grant = source?.levels[3].grants.find((g) => g.type === 'asi');
    expect(grant?.type).toBe('asi');
    if (grant?.type === 'asi') {
      expect(grant.key).toBe(createChoiceKey('asi', 'class', 'bard', 0));
      expect(grant.points).toBe(2);
    }
  });

  it('level 10 has the magical-secrets feature', () => {
    const featureIds = (source?.levels[9].grants ?? []).flatMap((g) => (g.type === 'feature' ? [g.feature.id] : []));
    expect(featureIds).toContain('bard-magical-secrets');
  });

  describe('level 1 spell-choice grants', () => {
    const l1Grants = source?.levels[0].grants ?? [];

    it('has a cantrip spell-choice grant (spellLevel: 0, count: 2)', () => {
      const cantripGrant = l1Grants.find((g) => g.type === 'spell-choice' && g.spellLevel === 0);
      expect(cantripGrant?.type).toBe('spell-choice');
      if (cantripGrant?.type === 'spell-choice') {
        expect(cantripGrant.spellLevel).toBe(0);
        expect(cantripGrant.count).toBe(2);
        expect(cantripGrant.spellList).toBe('bard');
      }
    });

    it('has a level-1 spell-choice grant (spellLevel: 1, count: 4)', () => {
      const l1SpellGrant = l1Grants.find((g) => g.type === 'spell-choice' && g.spellLevel === 1);
      expect(l1SpellGrant?.type).toBe('spell-choice');
      if (l1SpellGrant?.type === 'spell-choice') {
        expect(l1SpellGrant.spellLevel).toBe(1);
        expect(l1SpellGrant.count).toBe(4);
        expect(l1SpellGrant.spellList).toBe('bard');
      }
    });
  });
});

describe('Cleric class grant structures', () => {
  const source = getClassSource('cleric' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('has exactly 20 levels', () => {
    expect(source?.levels).toHaveLength(20);
  });

  it('level 1 has hit-die 8 and spellcasting with wis', () => {
    const hitDie = source?.levels[0].grants.find((g) => g.type === 'hit-die');
    expect(hitDie?.type).toBe('hit-die');
    if (hitDie?.type === 'hit-die') {
      expect(hitDie.die).toBe(8);
    }
    const spellcasting = source?.levels[0].grants.find((g) => g.type === 'spellcasting');
    expect(spellcasting?.type).toBe('spellcasting');
    if (spellcasting?.type === 'spellcasting') {
      expect(spellcasting.ability).toBe('wis');
    }
  });

  it('level 1 has a divine-order feature-choice between Protector and Thaumaturge', () => {
    const grant = source?.levels[0].grants.find((g) => g.type === 'feature-choice');
    expect(grant?.type).toBe('feature-choice');
    if (grant?.type === 'feature-choice') {
      expect(grant.key).toBe(createChoiceKey('feature-choice', 'class', 'cleric', 0));
      const optionIds = grant.options.map((o) => o.optionId);
      expect(optionIds).toEqual(['protector', 'thaumaturge']);
      const protector = grant.options.find((o) => o.optionId === 'protector');
      expect(protector?.featureId).toBe('cleric-divine-order-protector');
      const protectorProfs = protector?.grants.filter((g) => g.type === 'proficiency') ?? [];
      expect(protectorProfs).toHaveLength(2);
    }
  });

  it('level 7 has a blessed-strikes feature-choice between Divine Strike and Potent Spellcasting', () => {
    const grant = source?.levels[6].grants.find((g) => g.type === 'feature-choice');
    expect(grant?.type).toBe('feature-choice');
    if (grant?.type === 'feature-choice') {
      expect(grant.key).toBe(createChoiceKey('feature-choice', 'class', 'cleric', 1));
      const optionIds = grant.options.map((o) => o.optionId);
      expect(optionIds).toEqual(['divine-strike', 'potent-spellcasting']);
    }
  });

  it('level 3 has subclass grant for cleric', () => {
    const grant = source?.levels[2].grants.find((g) => g.type === 'subclass');
    expect(grant?.type).toBe('subclass');
    if (grant?.type === 'subclass') {
      expect(grant.classId).toBe('cleric');
    }
  });

  it('level 4 has ASI (index 0)', () => {
    const grant = source?.levels[3].grants.find((g) => g.type === 'asi');
    expect(grant?.type).toBe('asi');
    if (grant?.type === 'asi') {
      expect(grant.key).toBe(createChoiceKey('asi', 'class', 'cleric', 0));
      expect(grant.points).toBe(2);
    }
  });

  it('level 20 has greater-divine-intervention feature', () => {
    const featureIds = source?.levels[19].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('cleric-greater-divine-intervention');
  });
});

describe('Druid class grant structures', () => {
  const source = getClassSource('druid' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('has exactly 20 levels', () => {
    expect(source?.levels).toHaveLength(20);
  });

  it('level 1 has hit-die 8 and spellcasting with wis', () => {
    const hitDie = source?.levels[0].grants.find((g) => g.type === 'hit-die');
    expect(hitDie?.type).toBe('hit-die');
    if (hitDie?.type === 'hit-die') {
      expect(hitDie.die).toBe(8);
    }
    const spellcasting = source?.levels[0].grants.find((g) => g.type === 'spellcasting');
    expect(spellcasting?.type).toBe('spellcasting');
    if (spellcasting?.type === 'spellcasting') {
      expect(spellcasting.ability).toBe('wis');
    }
  });

  it('level 1 has nonmetal armor proficiencies', () => {
    const armorIds = source?.levels[0].grants
      .filter((g) => g.type === 'proficiency' && g.category === 'armor')
      .map((g) => (g.type === 'proficiency' ? g.id : ''));
    expect(armorIds).toContain('medium-nonmetal');
    expect(armorIds).toContain('shields-nonmetal');
  });

  it('level 2 has wild-shape and wild-companion features', () => {
    const featureIds = source?.levels[1].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('druid-wild-shape');
    expect(featureIds).toContain('druid-wild-companion');
  });

  it('level 3 has subclass grant for druid', () => {
    const grant = source?.levels[2].grants.find((g) => g.type === 'subclass');
    expect(grant?.type).toBe('subclass');
    if (grant?.type === 'subclass') {
      expect(grant.classId).toBe('druid');
    }
  });

  it('level 4 has ASI (index 0) and wild-shape-improvement-1', () => {
    const grants = source?.levels[3].grants ?? [];
    const asiGrant = grants.find((g) => g.type === 'asi');
    expect(asiGrant?.type).toBe('asi');
    if (asiGrant?.type === 'asi') {
      expect(asiGrant.points).toBe(2);
    }
    const featureIds = grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('druid-wild-shape-improvement-1');
  });

  it('level 1 has a primal-order feature-choice between Magician and Warden', () => {
    const grant = source?.levels[0].grants.find((g) => g.type === 'feature-choice');
    expect(grant?.type).toBe('feature-choice');
    if (grant?.type === 'feature-choice') {
      expect(grant.key).toBe(createChoiceKey('feature-choice', 'class', 'druid', 0));
      const optionIds = grant.options.map((o) => o.optionId);
      expect(optionIds).toEqual(['magician', 'warden']);
      const magician = grant.options.find((o) => o.optionId === 'magician');
      expect(magician?.featureId).toBe('druid-primal-order-magician');
      const warden = grant.options.find((o) => o.optionId === 'warden');
      expect(warden?.featureId).toBe('druid-primal-order-warden');
      const wardenProfs = warden?.grants.filter((g) => g.type === 'proficiency') ?? [];
      expect(wardenProfs).toHaveLength(2);
    }
  });

  it('level 5 has wild-resurgence feature', () => {
    const featureIds = source?.levels[4].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('druid-wild-resurgence');
  });

  it('level 7 has an elemental-fury feature-choice between Potent Spellcasting and Primal Strike', () => {
    const grant = source?.levels[6].grants.find((g) => g.type === 'feature-choice');
    expect(grant?.type).toBe('feature-choice');
    if (grant?.type === 'feature-choice') {
      expect(grant.key).toBe(createChoiceKey('feature-choice', 'class', 'druid', 1));
      const optionIds = grant.options.map((o) => o.optionId);
      expect(optionIds).toEqual(['potent-spellcasting', 'primal-strike']);
      const potentSpellcasting = grant.options.find((o) => o.optionId === 'potent-spellcasting');
      expect(potentSpellcasting?.featureId).toBe('druid-elemental-fury-potent-spellcasting');
      const primalStrike = grant.options.find((o) => o.optionId === 'primal-strike');
      expect(primalStrike?.featureId).toBe('druid-elemental-fury-primal-strike');
    }
  });

  it('level 15 has improved-elemental-fury feature', () => {
    const featureIds = source?.levels[14].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('druid-improved-elemental-fury');
  });

  it('level 20 has archdruid feature', () => {
    const featureIds = source?.levels[19].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('druid-archdruid');
  });
});

describe('Monk class grant structures', () => {
  const source = getClassSource('monk' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('has exactly 20 levels', () => {
    expect(source?.levels).toHaveLength(20);
  });

  it('level 1 has hit-die 8 and monk unarmored AC formula', () => {
    const hitDie = source?.levels[0].grants.find((g) => g.type === 'hit-die');
    expect(hitDie?.type).toBe('hit-die');
    if (hitDie?.type === 'hit-die') {
      expect(hitDie.die).toBe(8);
    }
    const acGrant = source?.levels[0].grants.find((g) => g.type === 'armor-class');
    if (acGrant?.type === 'armor-class' && acGrant.calculation.mode === 'unarmored') {
      expect(acGrant.calculation.formula).toBe('monk');
    }
  });

  it('level 2 has focus-points feature (not ki)', () => {
    const featureIds = source?.levels[1].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('monk-focus-points');
  });

  it('level 2 has resource-pool grant for focus-points', () => {
    const grant = source?.levels[1].grants.find((g) => g.type === 'resource-pool');
    expect(grant).toBeDefined();
    if (grant?.type === 'resource-pool') {
      expect(grant.poolId).toBe('focus-points');
      expect(grant.max.mode).toBe('class-level');
      if (grant.max.mode === 'class-level') {
        expect(grant.max.classId).toBe('monk');
      }
      expect(grant.regen).toBe('short-rest');
    }
  });

  it('level 3 has subclass grant and deflect-attacks feature', () => {
    const grants = source?.levels[2].grants ?? [];
    expect(grants.find((g) => g.type === 'subclass')).toBeDefined();
    const featureIds = grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('monk-deflect-attacks');
  });

  it('level 4 has ASI (index 0) and slow-fall feature', () => {
    const grants = source?.levels[3].grants ?? [];
    const asiGrant = grants.find((g) => g.type === 'asi');
    expect(asiGrant?.type).toBe('asi');
    if (asiGrant?.type === 'asi') {
      expect(asiGrant.points).toBe(2);
    }
    const featureIds = grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('monk-slow-fall');
  });

  it('level 20 has Body and Mind: +4 DEX and WIS to a maximum of 25', () => {
    const grants = source?.levels[19].grants ?? [];
    expect(grants).toContainEqual({ type: 'feature', feature: { id: 'monk-body-and-mind' } });
    expect(grants).toContainEqual({ type: 'ability-bonus', ability: 'dex', bonus: 4, maxScore: 25 });
    expect(grants).toContainEqual({ type: 'ability-bonus', ability: 'wis', bonus: 4, maxScore: 25 });
  });
});

describe('Paladin class grant structures', () => {
  const source = getClassSource('paladin' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('has exactly 20 levels', () => {
    expect(source?.levels).toHaveLength(20);
  });

  it('level 1 has hit-die 10 and spellcasting with cha', () => {
    const hitDie = source?.levels[0].grants.find((g) => g.type === 'hit-die');
    expect(hitDie?.type).toBe('hit-die');
    if (hitDie?.type === 'hit-die') {
      expect(hitDie.die).toBe(10);
    }
    const spellcasting = source?.levels[0].grants.find((g) => g.type === 'spellcasting');
    expect(spellcasting?.type).toBe('spellcasting');
    if (spellcasting?.type === 'spellcasting') {
      expect(spellcasting.ability).toBe('cha');
    }
  });

  it('level 1 has lay-on-hands; Divine Sense is a level-3 Channel Divinity option', () => {
    const featureIdsAt = (level: number) =>
      source?.levels[level - 1].grants.flatMap((g) => (g.type === 'feature' ? [g.feature.id] : []));
    expect(featureIdsAt(1)).toContain('paladin-lay-on-hands');
    expect(featureIdsAt(1)).not.toContain('paladin-divine-sense');
    expect(featureIdsAt(3)).toEqual(expect.arrayContaining(['paladin-channel-divinity', 'paladin-divine-sense']));
  });

  it('level 2 grants a Fighting Style choice', () => {
    expect(source?.levels[1].grants.find((g) => g.type === 'fighting-style-choice')?.key).toBe(
      createChoiceKey('fighting-style-choice', 'class', 'paladin', 0)
    );
  });

  it('level 3 Channel Divinity pool: 2 uses, 3 at L11, one back on a Short Rest', () => {
    expect(source?.levels[2].grants.find((g) => g.type === 'resource-pool')).toEqual({
      type: 'resource-pool',
      poolId: 'channel-divinity',
      max: {
        mode: 'level-steps',
        classId: 'paladin',
        steps: [
          { minLevel: 3, value: 2 },
          { minLevel: 11, value: 3 },
        ],
      },
      regen: { mode: 'compound', shortRestAmount: 1 },
    });
  });

  it('level 1 has a weapon-mastery-choice grant with count 2', () => {
    const grant = source?.levels[0].grants.find((g) => g.type === 'weapon-mastery-choice');
    expect(grant?.type).toBe('weapon-mastery-choice');
    if (grant?.type === 'weapon-mastery-choice') {
      expect(grant.count).toBe(2);
      expect(grant.key).toBe(createChoiceKey('weapon-mastery-choice', 'class', 'paladin', 0));
    }
  });

  it('level 3 has subclass grant for paladin', () => {
    const grant = source?.levels[2].grants.find((g) => g.type === 'subclass');
    expect(grant?.type).toBe('subclass');
    if (grant?.type === 'subclass') {
      expect(grant.classId).toBe('paladin');
    }
  });

  it('level 4 has ASI (index 0)', () => {
    const grant = source?.levels[3].grants.find((g) => g.type === 'asi');
    expect(grant?.type).toBe('asi');
    if (grant?.type === 'asi') {
      expect(grant.key).toBe(createChoiceKey('asi', 'class', 'paladin', 0));
      expect(grant.points).toBe(2);
    }
  });

  it('level 6 has aura-of-protection feature', () => {
    const featureIds = source?.levels[5].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('paladin-aura-of-protection');
  });

  it('level 20 has no base-class grants (it is an Oath subclass feature level)', () => {
    expect(source?.levels[19].grants).toHaveLength(0);
  });
});

describe('Ranger class grant structures', () => {
  const source = getClassSource('ranger' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('has exactly 20 levels', () => {
    expect(source?.levels).toHaveLength(20);
  });

  it("level 1 has hit-die 10, WIS spellcasting, and Favored Enemy (Hunter's Mark)", () => {
    const grants = source?.levels[0].grants ?? [];
    expect(grants).toContainEqual({ type: 'hit-die', die: 10 });
    expect(grants).toContainEqual({ type: 'spellcasting', ability: 'wis', source: 'class' });
    expect(grants).toContainEqual({ type: 'spell', spellId: 'hunters-mark', alwaysPrepared: true });
    expect(grants.find((g) => g.type === 'resource-pool')).toMatchObject({
      poolId: 'favored-enemy',
      max: {
        steps: [
          { minLevel: 1, value: 2 },
          { minLevel: 5, value: 3 },
          { minLevel: 9, value: 4 },
          { minLevel: 13, value: 5 },
          { minLevel: 17, value: 6 },
        ],
      },
      regen: 'long-rest',
    });
  });

  it('level 1 has a weapon-mastery-choice grant with count 2', () => {
    const grant = source?.levels[0].grants.find((g) => g.type === 'weapon-mastery-choice');
    expect(grant?.type).toBe('weapon-mastery-choice');
    if (grant?.type === 'weapon-mastery-choice') {
      expect(grant.count).toBe(2);
      expect(grant.key).toBe(createChoiceKey('weapon-mastery-choice', 'class', 'ranger', 0));
    }
  });

  it('level 2 has a fighting-style-choice', () => {
    const grants = source?.levels[1].grants ?? [];
    expect(grants.find((g) => g.type === 'spellcasting')).toBeUndefined();
    const fightingStyle = grants.find((g) => g.type === 'fighting-style-choice');
    expect(fightingStyle?.type).toBe('fighting-style-choice');
    if (fightingStyle?.type === 'fighting-style-choice') {
      expect(fightingStyle.key).toBe(createChoiceKey('fighting-style-choice', 'class', 'ranger', 0));
    }
  });

  it('level 3 has subclass grant', () => {
    const grants = source?.levels[2].grants ?? [];
    expect(grants.find((g) => g.type === 'subclass')).toBeDefined();
  });

  it('level 3 does not contain ranger-roving (2024 PHB places Roving at L6)', () => {
    const featureIds = (source?.levels[2].grants ?? [])
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).not.toContain('ranger-roving');
  });

  it('level 4 has ASI (index 0)', () => {
    const grant = source?.levels[3].grants.find((g) => g.type === 'asi');
    expect(grant?.type).toBe('asi');
    if (grant?.type === 'asi') {
      expect(grant.key).toBe(createChoiceKey('asi', 'class', 'ranger', 0));
      expect(grant.points).toBe(2);
    }
  });

  it('level 9 has expertise-choice (index 0) for two skills', () => {
    expect(source?.levels[5].grants.find((g) => g.type === 'expertise-choice')).toBeUndefined();
    const grant = source?.levels[8].grants.find((g) => g.type === 'expertise-choice');
    expect(grant).toMatchObject({ count: 2 });
    expect(grant?.type).toBe('expertise-choice');
    if (grant?.type === 'expertise-choice') {
      expect(grant.key).toBe(createChoiceKey('expertise-choice', 'class', 'ranger', 0));
    }
  });

  it('level 6 has ranger-roving feature + walk-equivalent climb + swim grants', () => {
    const grants = source?.levels[5].grants ?? [];
    const featureIds = grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('ranger-roving');
    expect(grants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'speed', mode: 'climb', value: 'walk-equivalent' }),
        expect.objectContaining({ type: 'speed', mode: 'swim', value: 'walk-equivalent' }),
      ])
    );
  });
});

describe('Sorcerer class grant structures', () => {
  const source = getClassSource('sorcerer' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('has exactly 20 levels', () => {
    expect(source?.levels).toHaveLength(20);
  });

  it('level 1 has hit-die 6 and spellcasting with cha', () => {
    const hitDie = source?.levels[0].grants.find((g) => g.type === 'hit-die');
    expect(hitDie?.type).toBe('hit-die');
    if (hitDie?.type === 'hit-die') {
      expect(hitDie.die).toBe(6);
    }
    const spellcasting = source?.levels[0].grants.find((g) => g.type === 'spellcasting');
    expect(spellcasting?.type).toBe('spellcasting');
    if (spellcasting?.type === 'spellcasting') {
      expect(spellcasting.ability).toBe('cha');
    }
  });

  it('level 1 has innate-sorcery feature', () => {
    const featureIds = source?.levels[0].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('sorcerer-innate-sorcery');
  });

  it('level 3 has subclass grant for sorcerer', () => {
    const grant = source?.levels[2].grants.find((g) => g.type === 'subclass');
    expect(grant?.type).toBe('subclass');
    if (grant?.type === 'subclass') {
      expect(grant.classId).toBe('sorcerer');
    }
  });

  it('level 4 has ASI (index 0)', () => {
    const grant = source?.levels[3].grants.find((g) => g.type === 'asi');
    expect(grant?.type).toBe('asi');
    if (grant?.type === 'asi') {
      expect(grant.key).toBe(createChoiceKey('asi', 'class', 'sorcerer', 0));
      expect(grant.points).toBe(2);
    }
  });

  it('level 5 has Sorcerous Restoration and level 20 has Arcane Apotheosis', () => {
    const featureIdsAt = (level: number) =>
      source?.levels[level - 1].grants.flatMap((g) => (g.type === 'feature' ? [g.feature.id] : []));
    expect(featureIdsAt(5)).toContain('sorcerer-sorcerous-restoration');
    expect(featureIdsAt(20)).toContain('sorcerer-arcane-apotheosis');
  });

  it('level 2 has resource-pool grant for sorcery-points with class-level max and long-rest regen', () => {
    const grant = source?.levels[1].grants.find((g) => g.type === 'resource-pool');
    expect(grant).toBeDefined();
    if (grant?.type === 'resource-pool') {
      expect(grant.poolId).toBe('sorcery-points');
      expect(grant.max.mode).toBe('class-level');
      if (grant.max.mode === 'class-level') {
        expect(grant.max.classId).toBe('sorcerer');
      }
      expect(grant.regen).toBe('long-rest');
    }
  });
});

describe('Warlock class grant structures', () => {
  const source = getClassSource('warlock' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('has exactly 20 levels', () => {
    expect(source?.levels).toHaveLength(20);
  });

  it('level 1 has hit-die 8 and spellcasting with cha', () => {
    const hitDie = source?.levels[0].grants.find((g) => g.type === 'hit-die');
    expect(hitDie?.type).toBe('hit-die');
    if (hitDie?.type === 'hit-die') {
      expect(hitDie.die).toBe(8);
    }
    const spellcasting = source?.levels[0].grants.find((g) => g.type === 'spellcasting');
    expect(spellcasting?.type).toBe('spellcasting');
    if (spellcasting?.type === 'spellcasting') {
      expect(spellcasting.ability).toBe('cha');
    }
  });

  it('level 1 has eldritch-invocations; Magical Cunning is level 2', () => {
    const featureIdsAt = (level: number) =>
      source?.levels[level - 1].grants.flatMap((g) => (g.type === 'feature' ? [g.feature.id] : []));
    expect(featureIdsAt(1)).toContain('warlock-eldritch-invocations');
    expect(featureIdsAt(1)).not.toContain('warlock-magical-cunning');
    expect(featureIdsAt(2)).toEqual(['warlock-magical-cunning']);
  });

  it('level 3 has only the subclass grant (2024 pacts are invocations)', () => {
    const grants = source?.levels[2].grants ?? [];
    expect(grants).toHaveLength(1);
    expect(grants[0].type).toBe('subclass');
  });

  it('level 4 has ASI (index 0)', () => {
    const grant = source?.levels[3].grants.find((g) => g.type === 'asi');
    expect(grant?.type).toBe('asi');
    if (grant?.type === 'asi') {
      expect(grant.key).toBe(createChoiceKey('asi', 'class', 'warlock', 0));
      expect(grant.points).toBe(2);
    }
  });

  it('level 11 has mystic-arcanum-6 feature', () => {
    const featureIds = source?.levels[10].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('warlock-mystic-arcanum-6');
  });

  it('level 20 has eldritch-master feature', () => {
    const featureIds = source?.levels[19].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('warlock-eldritch-master');
  });
});

describe('Wizard class grant structures', () => {
  const source = getClassSource('wizard' as ClassId);

  it('source is defined', () => {
    expect(source).toBeDefined();
  });

  it('has exactly 20 levels', () => {
    expect(source?.levels).toHaveLength(20);
  });

  it('level 1 has hit-die 6 and spellcasting with int', () => {
    const hitDie = source?.levels[0].grants.find((g) => g.type === 'hit-die');
    expect(hitDie?.type).toBe('hit-die');
    if (hitDie?.type === 'hit-die') {
      expect(hitDie.die).toBe(6);
    }
    const spellcasting = source?.levels[0].grants.find((g) => g.type === 'spellcasting');
    expect(spellcasting?.type).toBe('spellcasting');
    if (spellcasting?.type === 'spellcasting') {
      expect(spellcasting.ability).toBe('int');
    }
  });

  it('level 1 has arcane-recovery feature', () => {
    const featureIds = source?.levels[0].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('wizard-arcane-recovery');
  });

  it('level 3 has subclass grant for wizard', () => {
    const grant = source?.levels[2].grants.find((g) => g.type === 'subclass');
    expect(grant?.type).toBe('subclass');
    if (grant?.type === 'subclass') {
      expect(grant.classId).toBe('wizard');
    }
  });

  it('level 4 has ASI (index 0)', () => {
    const grant = source?.levels[3].grants.find((g) => g.type === 'asi');
    expect(grant?.type).toBe('asi');
    if (grant?.type === 'asi') {
      expect(grant.key).toBe(createChoiceKey('asi', 'class', 'wizard', 0));
      expect(grant.points).toBe(2);
    }
  });

  it('level 18 has spell-mastery feature', () => {
    const featureIds = source?.levels[17].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('wizard-spell-mastery');
  });

  it('level 20 has signature-spells feature', () => {
    const featureIds = source?.levels[19].grants
      .filter((g) => g.type === 'feature')
      .map((g) => (g.type === 'feature' ? g.feature.id : ''));
    expect(featureIds).toContain('wizard-signature-spells');
  });
});

describe('FeatureChoiceGrant i18n coverage', () => {
  function collectFeatureChoices(grants: readonly Grant[]): FeatureChoiceGrant[] {
    return grants.filter((g): g is FeatureChoiceGrant => g.type === 'feature-choice');
  }

  it('every FeatureChoiceOption.featureId has a non-empty name and description in gamedata.json', () => {
    const featureIds = new Set<string>();
    for (const classSource of CLASS_SOURCES) {
      for (const level of classSource.levels) {
        for (const choice of collectFeatureChoices(level.grants)) {
          for (const option of choice.options) featureIds.add(option.featureId);
        }
      }
    }
    for (const subclassSource of Object.values(SUBCLASS_SOURCES)) {
      for (const feature of subclassSource.features) {
        for (const choice of collectFeatureChoices(feature.grants)) {
          for (const option of choice.options) featureIds.add(option.featureId);
        }
      }
    }

    const missing: string[] = [];
    const features = gamedata.features as Record<string, { name?: string; description?: string }>;
    for (const featureId of featureIds) {
      const entry = features[featureId];
      if (!entry?.name || entry.name.length === 0) missing.push(`${featureId}.name`);
      if (!entry?.description || entry.description.length === 0) missing.push(`${featureId}.description`);
    }
    expect(missing).toEqual([]);
  });
});

// SRD 5.2.1 class tables: every class gains an Epic Boon at 19 and ASIs at 4/8/12/16;
// the Fighter adds 6 and 14, the Rogue adds 10.
describe('2024 ASI and Epic Boon levels (all classes)', () => {
  const extraAsi: Partial<Record<ClassId, readonly number[]>> = { fighter: [6, 14], rogue: [10] };

  it.each(CLASS_SOURCES.map((c) => [c.id, c] as const))('%s has ASIs exactly at its SRD levels', (id, source) => {
    const asiLevels = source.levels.flatMap((lv, i) => (lv.grants.some((g) => g.type === 'asi') ? [i + 1] : []));
    expect(asiLevels).toEqual([4, 8, 12, 16, ...(extraAsi[id] ?? [])].sort((a, b) => a - b));
  });

  it.each(CLASS_SOURCES.map((c) => [c.id, c] as const))(
    '%s gains an Epic Boon feat-choice (and no ASI) at level 19',
    (id, source) => {
      const grants = source.levels[18].grants;
      expect(grants).toHaveLength(1);
      expect(grants[0]).toMatchObject({ type: 'feat-choice', category: 'epicBoon', from: null });
      if (grants[0].type === 'feat-choice') {
        // Index 19 never pairs with an ASI companion (the either-or pairing is by index).
        expect(grants[0].key).toBe(createChoiceKey('feat-choice', 'class', id, 19));
      }
    }
  );

  it('no class grants a flat "*-epic-boon" feature any more', () => {
    for (const source of CLASS_SOURCES) {
      for (const lv of source.levels) {
        for (const g of lv.grants) {
          if (g.type === 'feature') expect(g.feature.id).not.toMatch(/-epic-boon$/);
        }
      }
    }
  });

  it('Barbarian Primal Champion raises STR and CON by 4 to a maximum of 25', () => {
    const grants = getClassSource('barbarian')?.levels[19].grants ?? [];
    expect(grants).toContainEqual({ type: 'ability-bonus', ability: 'str', bonus: 4, maxScore: 25 });
    expect(grants).toContainEqual({ type: 'ability-bonus', ability: 'con', bonus: 4, maxScore: 25 });
  });
});

// Base-class feature levels transcribed from the SRD 5.2.1 class tables (CC-BY-4.0).
// Barbarian, Bard and Cleric are corrected under their own issues (#305, #308, #310).
describe('base-class feature levels match the SRD 5.2.1 class tables', () => {
  const SRD_FEATURE_LEVELS: Partial<Record<ClassId, Readonly<Record<string, number>>>> = {
    cleric: {
      'cleric-channel-divinity': 2,
      'cleric-divine-spark': 2,
      'cleric-turn-undead': 2,
      'cleric-sear-undead': 5,
      'cleric-divine-intervention': 10,
      'cleric-improved-blessed-strikes': 14,
      'cleric-greater-divine-intervention': 20,
    },
    bard: {
      'bard-bardic-inspiration': 1,
      'bard-jack-of-all-trades': 2,
      'bard-font-of-inspiration': 5,
      'bard-countercharm': 7,
      'bard-magical-secrets': 10,
      'bard-superior-inspiration': 18,
      'bard-words-of-creation': 20,
    },
    druid: {
      'druid-druidic': 1,
      'druid-wild-shape': 2,
      'druid-wild-companion': 2,
      'druid-wild-shape-improvement-1': 4, // Known Forms 6 / max CR 1/2
      'druid-wild-resurgence': 5,
      'druid-wild-shape-improvement-2': 8, // Known Forms 8 / max CR 1, Fly Speed
      'druid-improved-elemental-fury': 15,
      'druid-beast-spells': 18,
      'druid-archdruid': 20,
    },
    fighter: {
      'fighter-second-wind': 1,
      'fighter-action-surge': 2,
      'fighter-tactical-mind': 2,
      'fighter-extra-attack': 5,
      'fighter-tactical-shift': 5,
      'fighter-indomitable': 9,
      'fighter-tactical-master': 9,
      'fighter-two-extra-attacks': 11,
      'fighter-studied-attacks': 13,
      'fighter-three-extra-attacks': 20,
    },
    monk: {
      'monk-martial-arts': 1,
      'monk-unarmored-defense': 1,
      'monk-focus-points': 2,
      'monk-unarmored-movement': 2,
      'monk-uncanny-metabolism': 2,
      'monk-deflect-attacks': 3,
      'monk-slow-fall': 4,
      'monk-extra-attack': 5,
      'monk-stunning-strike': 5,
      'monk-empowered-strikes': 6,
      'monk-evasion': 7,
      'monk-acrobatic-movement': 9,
      'monk-heightened-focus': 10,
      'monk-self-restoration': 10,
      'monk-deflect-energy': 13,
      'monk-disciplined-survivor': 14,
      'monk-perfect-focus': 15,
      'monk-superior-defense': 18,
      'monk-body-and-mind': 20,
    },
    paladin: {
      'paladin-lay-on-hands': 1,
      'paladin-divine-smite': 2,
      'paladin-channel-divinity': 3,
      'paladin-divine-sense': 3,
      'paladin-extra-attack': 5,
      'paladin-faithful-steed': 5,
      'paladin-aura-of-protection': 6,
      'paladin-abjure-foes': 9,
      'paladin-aura-of-courage': 10,
      'paladin-radiant-strikes': 11,
      'paladin-restoring-touch': 14,
      'paladin-aura-expansion': 18,
    },
    ranger: {
      'ranger-favored-enemy': 1,
      'ranger-weapon-mastery': 1,
      'ranger-deft-explorer': 2,
      'ranger-extra-attack': 5,
      'ranger-roving': 6,
      'ranger-tireless': 10,
      'ranger-relentless-hunter': 13,
      'ranger-natures-veil': 14,
      'ranger-precise-hunter': 17,
      'ranger-feral-senses': 18,
      'ranger-foe-slayer': 20,
    },
    rogue: {
      'rogue-sneak-attack': 1,
      'rogue-thieves-cant': 1,
      'rogue-cunning-action': 2,
      'rogue-steady-aim': 3,
      'rogue-cunning-strike': 5,
      'rogue-uncanny-dodge': 5,
      'rogue-evasion': 7,
      'rogue-reliable-talent': 7,
      'rogue-improved-cunning-strike': 11,
      'rogue-devious-strikes': 14,
      'rogue-slippery-mind': 15,
      'rogue-elusive': 18,
      'rogue-stroke-of-luck': 20,
    },
    sorcerer: {
      'sorcerer-innate-sorcery': 1,
      'sorcerer-font-of-magic': 2,
      'sorcerer-metamagic': 2,
      'sorcerer-sorcerous-restoration': 5,
      'sorcerer-sorcery-incarnate': 7,
      'sorcerer-metamagic-options': 10,
      'sorcerer-metamagic-17': 17,
      'sorcerer-arcane-apotheosis': 20,
    },
    warlock: {
      'warlock-eldritch-invocations': 1,
      'warlock-magical-cunning': 2,
      'warlock-contact-patron': 9,
      'warlock-mystic-arcanum-6': 11,
      'warlock-mystic-arcanum-7': 13,
      'warlock-mystic-arcanum-8': 15,
      'warlock-mystic-arcanum-9': 17,
      'warlock-eldritch-master': 20,
    },
    wizard: {
      'wizard-arcane-recovery': 1,
      'wizard-ritual-adept': 1,
      'wizard-scholar': 2,
      'wizard-memorize-spell': 5,
      'wizard-spell-mastery': 18,
      'wizard-signature-spells': 20,
    },
  };

  it.each(Object.entries(SRD_FEATURE_LEVELS))('%s base-class features sit at their SRD levels', (classId, expected) => {
    const source = getClassSource(classId as ClassId);
    const actual: Record<string, number> = {};
    source?.levels.forEach((lv, i) => {
      for (const g of lv.grants) if (g.type === 'feature') actual[g.feature.id] = i + 1;
    });
    // Every SRD feature is present at its level, and nothing extra hides in the base class.
    expect(actual).toEqual(expected);
  });
});

describe('Cleric Channel Divinity and starting equipment (SRD 5.2.1)', () => {
  const source = getClassSource('cleric');

  it('Channel Divinity is a pool of 2, 3 at L6, 4 at L18, regaining one on a Short Rest', () => {
    expect(source?.levels[1].grants).toContainEqual({
      type: 'resource-pool',
      poolId: 'channel-divinity',
      max: {
        mode: 'level-steps',
        classId: 'cleric',
        steps: [
          { minLevel: 2, value: 2 },
          { minLevel: 6, value: 3 },
          { minLevel: 18, value: 4 },
        ],
      },
      regen: { mode: 'compound', shortRestAmount: 1 },
    });
  });

  it.each([
    [4, 2],
    [10, 3],
  ])('level %i adds one cantrip (spell-choice index %i)', (level, index) => {
    expect(source?.levels[level - 1].grants).toContainEqual({
      type: 'spell-choice',
      key: createChoiceKey('spell-choice', 'class', 'cleric', index),
      count: 1,
      spellList: 'cleric',
      spellLevel: 0,
    });
  });

  it('level 1 offers the Cleric starting loadout', () => {
    expect(source?.levels[0].grants).toContainEqual({
      type: 'bundle-choice',
      key: createChoiceKey('bundle-choice', 'class', 'cleric', 0),
      category: 'loadout',
      bundleIds: ['cleric-loadout'],
    });
  });
});

describe('Paladin auras use the Aura of Protection emanation (#196)', () => {
  const auraFeatureIds = (grants: readonly Grant[]): string[] =>
    grants.flatMap((g) => (g.type === 'feature' && g.feature.inAuraOfProtection ? [g.feature.id] : []));

  it('flags Aura of Protection and Aura of Courage, but not Aura Expansion', () => {
    const grants = getClassSource('paladin')?.levels.flatMap((l) => l.grants) ?? [];
    expect(auraFeatureIds(grants)).toEqual(['paladin-aura-of-protection', 'paladin-aura-of-courage']);
  });

  it.each([
    ['oathofdevotion', 'oathofdevotion-aura-of-devotion'],
    ['oathofglory', 'oathofglory-aura-of-alacrity'],
    ['oathofancients', 'oathofancients-aura-of-warding'],
  ] as const)('flags the %s oath aura', (subclassId, featureId) => {
    const grants = SUBCLASS_SOURCES[subclassId].features.flatMap((f) => f.grants);
    expect(auraFeatureIds(grants)).toEqual([featureId]);
  });
});

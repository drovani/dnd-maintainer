import { describe, it, expect, vi } from 'vitest';
import { resolveSpellcasting } from '@/lib/resolver/spellcasting';
import type { GrantBundle } from '@/types/sources';
import type { AbilityKey } from '@/lib/dnd-helpers';
import type { ResolvedAbility } from '@/types/resolved';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeAbility(total: number): ResolvedAbility {
  const modifier = Math.floor((total - 10) / 2);
  return { base: total, bonuses: [], total, modifier };
}

function makeAbilities(
  overrides: Partial<Record<AbilityKey, number>> = {}
): Readonly<Record<AbilityKey, ResolvedAbility>> {
  const defaults: Record<AbilityKey, number> = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  const merged = { ...defaults, ...overrides };
  return {
    str: makeAbility(merged.str),
    dex: makeAbility(merged.dex),
    con: makeAbility(merged.con),
    int: makeAbility(merged.int),
    wis: makeAbility(merged.wis),
    cha: makeAbility(merged.cha),
  };
}

function makeClericBundles(level: number): GrantBundle[] {
  return [
    {
      source: { origin: 'class', id: 'cleric', level },
      grants: [{ type: 'spellcasting', ability: 'wis', source: 'class' }],
    },
  ];
}

function makePaladinBundles(level: number): GrantBundle[] {
  return [
    {
      source: { origin: 'class', id: 'paladin', level },
      grants: [{ type: 'spellcasting', ability: 'cha', source: 'class' }],
    },
  ];
}

function makeRangerBundles({ level }: { level: number }): GrantBundle[] {
  // Ranger gains spellcasting at L2 (verified in src/lib/sources/classes.ts).
  // An L1 ranger bundle must not include the spellcasting grant.
  if (level < 2) {
    return [{ source: { origin: 'class', id: 'ranger', level }, grants: [] }];
  }
  return [
    {
      source: { origin: 'class', id: 'ranger', level },
      grants: [{ type: 'spellcasting', ability: 'wis', source: 'class' }],
    },
  ];
}

function makeDruidBundles(level: number): GrantBundle[] {
  return [
    {
      source: { origin: 'class', id: 'druid', level },
      grants: [{ type: 'spellcasting', ability: 'wis', source: 'class' }],
    },
  ];
}

function makeWizardBundles(level: number): GrantBundle[] {
  return [
    {
      source: { origin: 'class', id: 'wizard', level },
      grants: [{ type: 'spellcasting', ability: 'int', source: 'class' }],
    },
  ];
}

function makeWarlockBundles(level: number): GrantBundle[] {
  return [
    {
      source: { origin: 'class', id: 'warlock', level },
      grants: [{ type: 'spellcasting', ability: 'cha', source: 'class' }],
    },
  ];
}

function makeBardBundles(level: number): GrantBundle[] {
  return [
    {
      source: { origin: 'class', id: 'bard', level },
      grants: [{ type: 'spellcasting', ability: 'cha', source: 'class' }],
    },
  ];
}

const NO_BUNDLES: readonly GrantBundle[] = [];

function makeInnateOnlyBundles(spellId: string): GrantBundle[] {
  return [
    {
      source: { origin: 'subclass', id: 'wildheart', classId: 'barbarian', level: 3 },
      grants: [{ type: 'spell', spellId, alwaysPrepared: true }],
    },
  ];
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('resolveSpellcasting', () => {
  const defaultAbilities = makeAbilities();

  it('returns null when no spellcasting grants and no spell grants', () => {
    expect(resolveSpellcasting(NO_BUNDLES, defaultAbilities, 2, 1)).toBeNull();
  });

  it('returns non-null when only spell-choice grants are present (no spellcasting or spell grants)', () => {
    // Guard: `if (spellcastingGrants.length === 0 && spellGrants.length === 0 && spellChoiceGrants.length === 0) return null`
    // A bundle with only spell-choice grants must NOT hit the early return.
    const bundles: GrantBundle[] = [
      {
        source: { origin: 'class', id: 'bard', level: 1 },
        grants: [
          {
            type: 'spell-choice',
            key: 'spell-choice:class:bard:cantrip-only' as never,
            count: 3,
            spellList: 'bard',
            spellLevel: 0,
          },
        ],
      },
    ];
    const result = resolveSpellcasting(bundles, makeAbilities(), 2, 1);
    expect(result).not.toBeNull();
    expect(result!.cantripsKnown).toBe(3);
    // No spellcasting grant → ability/DC/bonus are all null
    expect(result!.ability).toBeNull();
    expect(result!.spellSaveDC).toBeNull();
    expect(result!.spellAttackBonus).toBeNull();
    expect(result!.slots).toEqual([]);
  });

  describe('innate-only (non-spellcaster) with always-prepared spell grant', () => {
    it('uncatalogued spell with alwaysPrepared=true still routes to alwaysPreparedSpells (and warns)', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const result = resolveSpellcasting(makeInnateOnlyBundles('totally-unknown-spell'), defaultAbilities, 2, 3);
      expect(result).not.toBeNull();
      expect(result!.alwaysPreparedSpells).toContain('totally-unknown-spell');
      warnSpy.mockRestore();
    });

    it('returns non-null for non-spellcaster with alwaysPrepared spell grant', () => {
      const result = resolveSpellcasting(makeInnateOnlyBundles('speak-with-animals'), defaultAbilities, 2, 3);
      expect(result).not.toBeNull();
    });

    it('alwaysPreparedSpells contains the granted spell id', () => {
      const result = resolveSpellcasting(makeInnateOnlyBundles('speak-with-animals'), defaultAbilities, 2, 3);
      expect(result!.alwaysPreparedSpells).toEqual(['speak-with-animals']);
    });

    it('ability is null for innate-only caster', () => {
      const result = resolveSpellcasting(makeInnateOnlyBundles('speak-with-animals'), defaultAbilities, 2, 3);
      expect(result!.ability).toBeNull();
    });

    it('spellSaveDC is null for innate-only caster', () => {
      const result = resolveSpellcasting(makeInnateOnlyBundles('speak-with-animals'), defaultAbilities, 2, 3);
      expect(result!.spellSaveDC).toBeNull();
    });

    it('spellAttackBonus is null for innate-only caster', () => {
      const result = resolveSpellcasting(makeInnateOnlyBundles('speak-with-animals'), defaultAbilities, 2, 3);
      expect(result!.spellAttackBonus).toBeNull();
    });

    it('cantrips is empty array for innate-only caster', () => {
      const result = resolveSpellcasting(makeInnateOnlyBundles('speak-with-animals'), defaultAbilities, 2, 3);
      expect(result!.cantrips).toEqual([]);
    });
  });

  it('computes spellSaveDC = 8 + proficiencyBonus + abilityMod', () => {
    // WIS 16 → mod +3, PB 2 → DC = 8 + 2 + 3 = 13
    const abilities = makeAbilities({ wis: 16 });
    const result = resolveSpellcasting(makeClericBundles(1), abilities, 2, 1);
    expect(result).not.toBeNull();
    expect(result!.spellSaveDC).toBe(13);
  });

  it('computes spellAttackBonus = proficiencyBonus + abilityMod', () => {
    // WIS 16 → mod +3, PB 3 → bonus = 3 + 3 = 6
    const abilities = makeAbilities({ wis: 16 });
    const result = resolveSpellcasting(makeClericBundles(5), abilities, 3, 5);
    expect(result).not.toBeNull();
    expect(result!.spellAttackBonus).toBe(6);
  });

  describe('full caster (cleric) spell slots', () => {
    const abilities = makeAbilities({ wis: 14 });

    it('level 1: [2]', () => {
      const result = resolveSpellcasting(makeClericBundles(1), abilities, 2, 1);
      expect(result!.slots).toEqual([2]);
      expect(result!.pactMagic).toBeNull();
    });

    it('level 5: [4, 3, 2]', () => {
      const result = resolveSpellcasting(makeClericBundles(5), abilities, 3, 5);
      expect(result!.slots).toEqual([4, 3, 2]);
    });

    it('level 11: [4, 3, 3, 3, 2, 1]', () => {
      const result = resolveSpellcasting(makeClericBundles(11), abilities, 4, 11);
      expect(result!.slots).toEqual([4, 3, 3, 3, 2, 1]);
    });

    it('level 20: [4, 3, 3, 3, 3, 2, 2, 1, 1]', () => {
      const result = resolveSpellcasting(makeClericBundles(20), abilities, 6, 20);
      expect(result!.slots).toEqual([4, 3, 3, 3, 3, 2, 2, 1, 1]);
    });
  });

  describe('half caster (paladin) spell slots', () => {
    const abilities = makeAbilities({ cha: 12 });

    it('level 1: empty slots (not yet a caster)', () => {
      const result = resolveSpellcasting(makePaladinBundles(1), abilities, 2, 1);
      expect(result!.slots).toEqual([]);
    });

    it('level 5: [4, 2]', () => {
      const result = resolveSpellcasting(makePaladinBundles(5), abilities, 3, 5);
      expect(result!.slots).toEqual([4, 2]);
    });
  });

  describe('warlock pact magic', () => {
    const abilities = makeAbilities({ cha: 16 });

    it('level 1: pactMagic { count: 1, slotLevel: 1 }, slots is empty array', () => {
      const result = resolveSpellcasting(makeWarlockBundles(1), abilities, 2, 1);
      expect(result!.slots).toEqual([]);
      expect(result!.pactMagic).toEqual({ count: 1, slotLevel: 1 });
    });

    it('level 5: pactMagic { count: 2, slotLevel: 3 }', () => {
      const result = resolveSpellcasting(makeWarlockBundles(5), abilities, 3, 5);
      expect(result!.slots).toEqual([]);
      expect(result!.pactMagic).toEqual({ count: 2, slotLevel: 3 });
    });

    it('level 11: pactMagic { count: 3, slotLevel: 5 }', () => {
      const result = resolveSpellcasting(makeWarlockBundles(11), abilities, 4, 11);
      expect(result!.slots).toEqual([]);
      expect(result!.pactMagic).toEqual({ count: 3, slotLevel: 5 });
    });

    it('level 17: pactMagic { count: 4, slotLevel: 5 }', () => {
      const result = resolveSpellcasting(makeWarlockBundles(17), abilities, 6, 17);
      expect(result!.slots).toEqual([]);
      expect(result!.pactMagic).toEqual({ count: 4, slotLevel: 5 });
    });
  });

  describe('preparedCount', () => {
    it('cleric L5 wis+3 → 8', () => {
      const abilities = makeAbilities({ wis: 16 });
      const result = resolveSpellcasting(makeClericBundles(5), abilities, 3, 5);
      expect(result!.preparedCount).toBe(8);
    });

    it('paladin L4 cha+1 → 5', () => {
      const abilities = makeAbilities({ cha: 12 });
      const result = resolveSpellcasting(makePaladinBundles(4), abilities, 2, 4);
      expect(result!.preparedCount).toBe(5);
    });

    it('ranger L8 wis+2 → 10', () => {
      const abilities = makeAbilities({ wis: 14 });
      const result = resolveSpellcasting(makeRangerBundles({ level: 8 }), abilities, 3, 8);
      expect(result!.preparedCount).toBe(10);
    });

    it('bard L5 → preparedCount 0 (known-spell caster)', () => {
      const abilities = makeAbilities({ cha: 16 });
      const result = resolveSpellcasting(makeBardBundles(5), abilities, 3, 5);
      expect(result!.preparedCount).toBe(0);
    });

    it('warlock L5 → preparedCount 0 (known-spell caster)', () => {
      const abilities = makeAbilities({ cha: 16 });
      const result = resolveSpellcasting(makeWarlockBundles(5), abilities, 3, 5);
      expect(result!.preparedCount).toBe(0);
    });

    it('floors preparedCount at 1 when level + mod would be 0 or negative (cleric L1 wis-2)', () => {
      const abilities = makeAbilities({ wis: 6 });
      const result = resolveSpellcasting(makeClericBundles(1), abilities, 2, 1);
      expect(result!.preparedCount).toBe(1);
    });

    it('druid L1 wis+2 → 3', () => {
      // max(1, 1 + 2) = 3
      const abilities = makeAbilities({ wis: 14 });
      const result = resolveSpellcasting(makeDruidBundles(1), abilities, 2, 1);
      expect(result!.preparedCount).toBe(3);
    });

    it('druid L20 wis+4 → 24', () => {
      // max(1, 20 + 4) = 24
      const abilities = makeAbilities({ wis: 18 });
      const result = resolveSpellcasting(makeDruidBundles(20), abilities, 6, 20);
      expect(result!.preparedCount).toBe(24);
    });

    it('wizard L1 int 8 (mod -1) → 1 (floor)', () => {
      // max(1, 1 + (-1)) = max(1, 0) = 1
      const abilities = makeAbilities({ int: 8 });
      const result = resolveSpellcasting(makeWizardBundles(1), abilities, 2, 1);
      expect(result!.preparedCount).toBe(1);
    });

    it('paladin L2 cha+1 → 3', () => {
      // max(1, 2 + 1) = 3
      const abilities = makeAbilities({ cha: 12 });
      const result = resolveSpellcasting(makePaladinBundles(2), abilities, 2, 2);
      expect(result!.preparedCount).toBe(3);
    });

    it('ranger L2 wis 6 (mod -2) → 1 (floor — raw 0 clamped)', () => {
      // max(1, 2 + (-2)) = max(1, 0) = 1 — floor branch actually triggers
      const abilities = makeAbilities({ wis: 6 });
      const result = resolveSpellcasting(makeRangerBundles({ level: 2 }), abilities, 2, 2);
      expect(result!.preparedCount).toBe(1);
    });
  });

  describe('spell grant routing', () => {
    it('alwaysPrepared=true goes to alwaysPreparedSpells', () => {
      const bundles: GrantBundle[] = [
        ...makeClericBundles(1),
        {
          source: { origin: 'class', id: 'cleric', level: 1 },
          grants: [{ type: 'spell', spellId: 'bless', alwaysPrepared: true }],
        },
      ];
      const result = resolveSpellcasting(bundles, defaultAbilities, 2, 1);
      expect(result!.alwaysPreparedSpells).toContain('bless');
      expect(result!.knownSpells).not.toContain('bless');
    });

    it('alwaysPrepared=false goes to knownSpells', () => {
      const bundles: GrantBundle[] = [
        ...makeClericBundles(1),
        {
          source: { origin: 'class', id: 'cleric', level: 1 },
          grants: [{ type: 'spell', spellId: 'guiding-bolt', alwaysPrepared: false }],
        },
      ];
      const result = resolveSpellcasting(bundles, defaultAbilities, 2, 1);
      expect(result!.knownSpells.map((e) => e.spellId)).toContain('guiding-bolt');
      expect(result!.alwaysPreparedSpells).not.toContain('guiding-bolt');
    });
  });

  it('non-class spellcasting source (feat) returns empty slots, null pactMagic, 0 preparedCount', () => {
    const bundles: GrantBundle[] = [
      {
        source: { origin: 'feat', id: 'magic-initiate' },
        grants: [{ type: 'spellcasting', ability: 'int', source: 'feat' }],
      },
    ];
    const abilities = makeAbilities({ int: 14 });
    const result = resolveSpellcasting(bundles, abilities, 2, 1);
    expect(result).not.toBeNull();
    expect(result!.slots).toEqual([]);
    expect(result!.pactMagic).toBeNull();
    expect(result!.preparedCount).toBe(0);
  });

  describe('full caster (druid) spell slots', () => {
    const abilities = makeAbilities({ wis: 14 });

    it('level 5: [4, 3, 2]', () => {
      const result = resolveSpellcasting(makeDruidBundles(5), abilities, 3, 5);
      expect(result!.slots).toEqual([4, 3, 2]);
      expect(result!.pactMagic).toBeNull();
    });

    it('level 5 wis+2 → preparedCount 7 (level + wisMod)', () => {
      // max(1, 5 + 2) = 7
      const result = resolveSpellcasting(makeDruidBundles(5), abilities, 3, 5);
      expect(result!.preparedCount).toBe(7);
    });
  });

  describe('full caster (wizard) spell slots', () => {
    it('level 1 int+4 → slots [2], preparedCount 5', () => {
      // max(1, 1 + 4) = 5
      const abilities = makeAbilities({ int: 18 });
      const result = resolveSpellcasting(makeWizardBundles(1), abilities, 2, 1);
      expect(result!.slots).toEqual([2]);
      expect(result!.pactMagic).toBeNull();
      expect(result!.preparedCount).toBe(5);
    });
  });

  describe('half caster (ranger) caster gate at level 2', () => {
    it('level 1: no spellcasting grant → resolveSpellcasting returns null', () => {
      const abilities = makeAbilities({ wis: 14 });
      const result = resolveSpellcasting(makeRangerBundles({ level: 1 }), abilities, 2, 1);
      expect(result).toBeNull();
    });

    it('level 2: slots [2], positive preparedCount', () => {
      // max(1, 2 + 2) = 4
      const abilities = makeAbilities({ wis: 14 });
      const result = resolveSpellcasting(makeRangerBundles({ level: 2 }), abilities, 2, 2);
      expect(result!.slots).toEqual([2]);
      expect(result!.preparedCount).toBeGreaterThan(0);
    });
  });

  describe('class vs feat spellcasting grant precedence', () => {
    it('class grant takes priority over feat grant: ability and slots follow cleric, not feat', () => {
      // Both a class spellcasting grant (cleric, wis) and a feat grant (magic-initiate wizard option, int)
      // are present. The resolver must select the class grant.
      const bundles: GrantBundle[] = [
        {
          source: { origin: 'class', id: 'cleric', level: 1 },
          grants: [{ type: 'spellcasting', ability: 'wis', source: 'class' }],
        },
        {
          source: { origin: 'feat', id: 'magic-initiate' },
          grants: [{ type: 'spellcasting', ability: 'int', source: 'feat' }],
        },
      ];
      // wis 16 (+3), int 18 (+4) — ensure the two abilities are distinguishable
      const abilities = makeAbilities({ wis: 16, int: 18 });
      const result = resolveSpellcasting(bundles, abilities, 2, 1);
      expect(result).not.toBeNull();
      expect(result!.ability).toBe('wis');
      expect(result!.slots).toEqual([2]); // cleric L1 full-caster slots
      expect(result!.preparedCount).toBe(4); // max(1, 1 + 3)
    });
  });

  describe('cantrips behavior', () => {
    it('cleric L1 with no spell grants: cantrips is []', () => {
      const abilities = makeAbilities({ wis: 14 });
      const result = resolveSpellcasting(makeClericBundles(1), abilities, 2, 1);
      expect(result!.cantrips).toEqual([]);
    });

    it('level-0 catalog spell routes to cantrips, not knownSpells', () => {
      const bundles: GrantBundle[] = [
        ...makeDruidBundles(1),
        {
          source: { origin: 'class', id: 'druid', level: 1 },
          grants: [{ type: 'spell', spellId: 'guidance', alwaysPrepared: false }],
        },
      ];
      const abilities = makeAbilities({ wis: 14 });
      const result = resolveSpellcasting(bundles, abilities, 2, 1);
      expect(result!.cantrips).toContain('guidance');
      expect(result!.knownSpells).not.toContain('guidance');
    });

    it('level-0 catalog spell does not go to alwaysPreparedSpells even when alwaysPrepared=true', () => {
      // alwaysPrepared takes priority regardless of spell level
      const bundles: GrantBundle[] = [
        ...makeClericBundles(1),
        {
          source: { origin: 'class', id: 'cleric', level: 1 },
          grants: [{ type: 'spell', spellId: 'guidance', alwaysPrepared: true }],
        },
      ];
      const abilities = makeAbilities({ wis: 14 });
      const result = resolveSpellcasting(bundles, abilities, 2, 1);
      expect(result!.alwaysPreparedSpells).toContain('guidance');
      expect(result!.cantrips).not.toContain('guidance');
    });

    it('unknown spell id (not in catalog) with alwaysPrepared=false routes to knownSpells', () => {
      const bundles: GrantBundle[] = [
        ...makeClericBundles(1),
        {
          source: { origin: 'class', id: 'cleric', level: 1 },
          grants: [{ type: 'spell', spellId: 'guiding-bolt', alwaysPrepared: false }],
        },
      ];
      const abilities = makeAbilities({ wis: 14 });
      const result = resolveSpellcasting(bundles, abilities, 2, 1);
      expect(result!.knownSpells.map((e) => e.spellId)).toContain('guiding-bolt');
      expect(result!.cantrips).not.toContain('guiding-bolt');
    });

    it('uncatalogued spell with alwaysPrepared=false routes to knownSpells (not cantrips)', () => {
      const bundles: GrantBundle[] = [
        ...makeClericBundles(1),
        {
          source: { origin: 'class', id: 'cleric', level: 1 },
          grants: [{ type: 'spell', spellId: 'totally-unknown-spell', alwaysPrepared: false }],
        },
      ];
      const abilities = makeAbilities({ wis: 14 });
      const result = resolveSpellcasting(bundles, abilities, 2, 1);
      expect(result!.knownSpells.map((e) => e.spellId)).toContain('totally-unknown-spell');
      expect(result!.cantrips).not.toContain('totally-unknown-spell');
    });

    it('multiple druid cantrips all route to cantrips array', () => {
      const bundles: GrantBundle[] = [
        ...makeDruidBundles(1),
        {
          source: { origin: 'class', id: 'druid', level: 1 },
          grants: [
            { type: 'spell', spellId: 'druidcraft', alwaysPrepared: false },
            { type: 'spell', spellId: 'thorn-whip', alwaysPrepared: false },
          ],
        },
      ];
      const abilities = makeAbilities({ wis: 14 });
      const result = resolveSpellcasting(bundles, abilities, 2, 1);
      expect(result!.cantrips).toContain('druidcraft');
      expect(result!.cantrips).toContain('thorn-whip');
      expect(result!.knownSpells).not.toContain('druidcraft');
      expect(result!.knownSpells).not.toContain('thorn-whip');
    });
  });

  describe('cantripsKnown aggregation', () => {
    it('zero when no spell-choice grants present', () => {
      const result = resolveSpellcasting(makeClericBundles(1), makeAbilities({ wis: 14 }), 2, 1);
      expect(result!.cantripsKnown).toBe(0);
    });

    it('single cantrip spell-choice grant (count:N) → cantripsKnown === N', () => {
      const bundles: GrantBundle[] = [
        ...makeBardBundles(1),
        {
          source: { origin: 'class', id: 'bard', level: 1 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:bard:cantrip-test' as never,
              count: 3,
              spellList: 'bard',
              spellLevel: 0,
            },
          ],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ cha: 14 }), 2, 1);
      expect(result!.cantripsKnown).toBe(3);
    });

    it('two cantrip spell-choice grants sum their counts', () => {
      const bundles: GrantBundle[] = [
        ...makeWizardBundles(1),
        {
          source: { origin: 'class', id: 'wizard', level: 1 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:wizard:cantrip-a' as never,
              count: 2,
              spellList: 'wizard',
              spellLevel: 0,
            },
          ],
        },
        {
          source: { origin: 'class', id: 'wizard', level: 4 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:wizard:cantrip-b' as never,
              count: 1,
              spellList: 'wizard',
              spellLevel: 0,
            },
          ],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ int: 14 }), 2, 4);
      expect(result!.cantripsKnown).toBe(3);
    });

    it('leveled spell-choice grants do not contribute to cantripsKnown', () => {
      const bundles: GrantBundle[] = [
        ...makeBardBundles(1),
        {
          source: { origin: 'class', id: 'bard', level: 1 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:bard:cantrip-1' as never,
              count: 2,
              spellList: 'bard',
              spellLevel: 0,
            },
            {
              type: 'spell-choice',
              key: 'spell-choice:class:bard:level1-1' as never,
              count: 4,
              spellList: 'bard',
              spellLevel: 1,
            },
          ],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ cha: 14 }), 2, 1);
      expect(result!.cantripsKnown).toBe(2);
    });
  });

  describe('spellsKnown aggregation', () => {
    it('empty when no spell-choice grants present', () => {
      const result = resolveSpellcasting(makeClericBundles(1), makeAbilities({ wis: 14 }), 2, 1);
      expect(result!.spellsKnown).toEqual([]);
    });

    it('single leveled spell-choice grant → spellsKnown entry with matching level and count', () => {
      const bundles: GrantBundle[] = [
        ...makeBardBundles(1),
        {
          source: { origin: 'class', id: 'bard', level: 1 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:bard:l1-a' as never,
              count: 4,
              spellList: 'bard',
              spellLevel: 1,
            },
          ],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ cha: 14 }), 2, 1);
      expect(result!.spellsKnown).toEqual([{ spellLevel: 1, count: 4 }]);
    });

    it('two grants at different levels → two spellsKnown entries sorted by level', () => {
      const bundles: GrantBundle[] = [
        ...makeBardBundles(1),
        {
          source: { origin: 'class', id: 'bard', level: 1 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:bard:l1-a' as never,
              count: 2,
              spellList: 'bard',
              spellLevel: 1,
            },
            {
              type: 'spell-choice',
              key: 'spell-choice:class:bard:l2-a' as never,
              count: 1,
              spellList: 'bard',
              spellLevel: 2,
            },
          ],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ cha: 14 }), 2, 1);
      expect(result!.spellsKnown).toContainEqual({ spellLevel: 1, count: 2 });
      expect(result!.spellsKnown).toContainEqual({ spellLevel: 2, count: 1 });
      expect(result!.spellsKnown).toHaveLength(2);
    });

    it('two grants at the same spell level accumulate their counts', () => {
      const bundles: GrantBundle[] = [
        ...makeBardBundles(1),
        {
          source: { origin: 'class', id: 'bard', level: 1 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:bard:l1-a' as never,
              count: 4,
              spellList: 'bard',
              spellLevel: 1,
            },
          ],
        },
        {
          source: { origin: 'class', id: 'bard', level: 2 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:bard:l1-b' as never,
              count: 1,
              spellList: 'bard',
              spellLevel: 1,
            },
          ],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ cha: 14 }), 2, 2);
      expect(result!.spellsKnown).toEqual([{ spellLevel: 1, count: 5 }]);
    });

    it('cantrip grants do not contribute to spellsKnown', () => {
      const bundles: GrantBundle[] = [
        ...makeWizardBundles(1),
        {
          source: { origin: 'class', id: 'wizard', level: 1 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:wizard:cantrip-1' as never,
              count: 3,
              spellList: 'wizard',
              spellLevel: 0,
            },
          ],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ int: 14 }), 2, 1);
      expect(result!.spellsKnown).toEqual([]);
    });
  });

  describe('knownSpells entries carry spellLevel', () => {
    it('catalogued level-1 spell grant → knownSpells entry has spellLevel: 1', () => {
      // bless is a catalogued level-1 spell (not alwaysPrepared here)
      const bundles: GrantBundle[] = [
        ...makeBardBundles(1),
        {
          source: { origin: 'class', id: 'bard', level: 1 },
          grants: [{ type: 'spell', spellId: 'bless', alwaysPrepared: false }],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ cha: 14 }), 2, 1);
      const entry = result!.knownSpells.find((e) => e.spellId === 'bless');
      expect(entry).toBeDefined();
      expect(entry!.spellLevel).toBe(1);
    });

    it('catalogued level-3 spell grant → knownSpells entry has spellLevel: 3', () => {
      // fireball is a catalogued level-3 spell
      const bundles: GrantBundle[] = [
        ...makeWizardBundles(1),
        {
          source: { origin: 'class', id: 'wizard', level: 1 },
          grants: [{ type: 'spell', spellId: 'fireball', alwaysPrepared: false }],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ int: 14 }), 2, 1);
      const entry = result!.knownSpells.find((e) => e.spellId === 'fireball');
      expect(entry).toBeDefined();
      expect(entry!.spellLevel).toBe(3);
    });

    it('cantrip spell grant goes to cantrips, NOT knownSpells', () => {
      // guidance is a catalogued level-0 cantrip
      const bundles: GrantBundle[] = [
        ...makeDruidBundles(1),
        {
          source: { origin: 'class', id: 'druid', level: 1 },
          grants: [{ type: 'spell', spellId: 'guidance', alwaysPrepared: false }],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ wis: 14 }), 2, 1);
      expect(result!.cantrips).toContain('guidance');
      expect(result!.knownSpells.map((e) => e.spellId)).not.toContain('guidance');
    });

    it('uncatalogued spell grant → knownSpells entry has spellLevel: 0 (fallback)', () => {
      const bundles: GrantBundle[] = [
        ...makeClericBundles(1),
        {
          source: { origin: 'class', id: 'cleric', level: 1 },
          grants: [{ type: 'spell', spellId: 'uncatalogued-spell-xyz', alwaysPrepared: false }],
        },
      ];
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const result = resolveSpellcasting(bundles, makeAbilities({ wis: 14 }), 2, 1);
      warnSpy.mockRestore();
      const entry = result!.knownSpells.find((e) => e.spellId === 'uncatalogued-spell-xyz');
      expect(entry).toBeDefined();
      expect(entry!.spellLevel).toBe(0);
    });
  });

  describe('headline class counts: non-zero cantripsKnown and spellsKnown', () => {
    it('bard L1 (full known caster): cantripsKnown=2, spellsKnown has level-1 entry with count 4', () => {
      // Bard L1 has: +2 cantrips (spell-choice spellLevel:0 count:2) and +4 L1 spells
      const bundles: GrantBundle[] = [
        ...makeBardBundles(1),
        {
          source: { origin: 'class', id: 'bard', level: 1 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:bard:cantrips-l1' as never,
              count: 2,
              spellList: 'bard',
              spellLevel: 0,
            },
            {
              type: 'spell-choice',
              key: 'spell-choice:class:bard:spells-l1' as never,
              count: 4,
              spellList: 'bard',
              spellLevel: 1,
            },
          ],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ cha: 16 }), 2, 1);
      expect(result!.cantripsKnown).toBeGreaterThan(0);
      expect(result!.cantripsKnown).toBe(2);
      const l1Entry = result!.spellsKnown.find((e) => e.spellLevel === 1);
      expect(l1Entry).toBeDefined();
      expect(l1Entry!.count).toBe(4);
    });

    it('ranger L2 (half caster, starts at L2): spellsKnown has level-1 entry when spell-choice grant present', () => {
      // Ranger gains spellcasting at L2; a spell-choice grant for L1 is needed to test spellsKnown
      const bundles: GrantBundle[] = [
        ...makeRangerBundles({ level: 2 }),
        {
          source: { origin: 'class', id: 'ranger', level: 2 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:ranger:l1-test' as never,
              count: 2,
              spellList: 'ranger',
              spellLevel: 1,
            },
          ],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ wis: 14 }), 2, 2);
      expect(result!.cantripsKnown).toBe(0); // rangers have no cantrips
      const l1Entry = result!.spellsKnown.find((e) => e.spellLevel === 1);
      expect(l1Entry).toBeDefined();
      expect(l1Entry!.count).toBeGreaterThan(0);
      expect(l1Entry!.count).toBe(2);
    });

    it('warlock L1 (pact caster): cantripsKnown reflects cantrip spell-choice grant count', () => {
      // Warlocks use pact magic; cantripsKnown comes from spell-choice grants with spellLevel:0
      const bundles: GrantBundle[] = [
        ...makeWarlockBundles(1),
        {
          source: { origin: 'class', id: 'warlock', level: 1 },
          grants: [
            {
              type: 'spell-choice',
              key: 'spell-choice:class:warlock:cantrips-l1' as never,
              count: 2,
              spellList: 'warlock',
              spellLevel: 0,
            },
            {
              type: 'spell-choice',
              key: 'spell-choice:class:warlock:spells-l1' as never,
              count: 2,
              spellList: 'warlock',
              spellLevel: 1,
            },
          ],
        },
      ];
      const result = resolveSpellcasting(bundles, makeAbilities({ cha: 16 }), 2, 1);
      expect(result!.pactMagic).not.toBeNull(); // confirms warlock pact magic path
      expect(result!.cantripsKnown).toBeGreaterThan(0);
      expect(result!.cantripsKnown).toBe(2);
      const l1Entry = result!.spellsKnown.find((e) => e.spellLevel === 1);
      expect(l1Entry).toBeDefined();
      expect(l1Entry!.count).toBe(2);
    });
  });
});

describe('resolveSpellcasting — Magic Initiate spellcasting ability (featCasting)', () => {
  const miIntBundle: GrantBundle = {
    source: { origin: 'feat', id: 'magic-initiate' },
    grants: [{ type: 'spellcasting', ability: 'int', source: 'feat' }],
  };

  it('a caster keeps its class profile and lists the feat ability with its own DC and attack', () => {
    const result = resolveSpellcasting(
      [...makeClericBundles(1), miIntBundle],
      makeAbilities({ wis: 16, int: 12 }),
      2,
      1
    );
    expect(result).toMatchObject({ ability: 'wis', spellSaveDC: 13, spellAttackBonus: 5 });
    expect(result?.featCasting).toEqual([
      { origin: 'feat', sourceId: 'magic-initiate', ability: 'int', spellSaveDC: 11, spellAttackBonus: 3 },
    ]);
  });

  it('a non-caster gets no main profile from the feat; its DC is only in featCasting', () => {
    const backgroundMi: GrantBundle = {
      source: { origin: 'background', id: 'acolyte' },
      grants: [{ type: 'spellcasting', ability: 'cha', source: 'feat' }],
    };
    const result = resolveSpellcasting([backgroundMi], makeAbilities({ cha: 14 }), 2, 1);
    expect(result).toMatchObject({ ability: null, spellSaveDC: null, spellAttackBonus: null, slots: [] });
    expect(result?.featCasting).toEqual([
      { origin: 'background', sourceId: 'acolyte', ability: 'cha', spellSaveDC: 12, spellAttackBonus: 4 },
    ]);
  });

  it('lists two copies of the feat with the same ability once, and different abilities separately', () => {
    const wisCopy: GrantBundle = {
      source: { origin: 'feat', id: 'magic-initiate' },
      grants: [{ type: 'spellcasting', ability: 'wis', source: 'feat' }],
    };
    const abilitiesOf = (bundles: GrantBundle[]) =>
      resolveSpellcasting(bundles, makeAbilities(), 2, 1)?.featCasting.map((e) => e.ability);
    expect(abilitiesOf([miIntBundle, miIntBundle])).toEqual(['int']);
    expect(abilitiesOf([miIntBundle, wisCopy])).toEqual(['int', 'wis']);
  });

  it('returns an empty featCasting list without feat spellcasting', () => {
    expect(resolveSpellcasting(makeClericBundles(1), makeAbilities(), 2, 1)?.featCasting).toEqual([]);
  });
});

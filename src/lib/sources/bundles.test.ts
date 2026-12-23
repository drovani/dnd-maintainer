import { describe, it, expect } from 'vitest';
import {
  BUNDLE_CATALOG,
  getBundleDef,
  getItemsForSlot,
  requireBundleDef,
  resolveBundleRef,
} from '@/lib/sources/bundles';
import { getItemDef } from '@/lib/sources/items';

describe('BUNDLE_CATALOG', () => {
  it('has unique ids', () => {
    const ids = BUNDLE_CATALOG.map((b) => b.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  it('every bundle has at least one fixed item or slot', () => {
    for (const bundle of BUNDLE_CATALOG) {
      expect(
        bundle.contents.length + bundle.slots.length,
        `bundle "${bundle.id}" must have at least one item or slot`
      ).toBeGreaterThan(0);
    }
  });

  it('all content itemIds resolve via getItemDef', () => {
    for (const bundle of BUNDLE_CATALOG) {
      for (const { itemId } of bundle.contents) {
        const def = getItemDef(itemId);
        expect(def, `bundle "${bundle.id}" references unknown itemId "${itemId}"`).toBeDefined();
      }
    }
  });

  it('every slot filter yields a non-empty candidate list', () => {
    for (const bundle of BUNDLE_CATALOG) {
      for (const slot of bundle.slots) {
        const candidates = getItemsForSlot(slot.filter);
        expect(
          candidates.length,
          `bundle "${bundle.id}" slot "${slot.slotKey}" has no candidate items`
        ).toBeGreaterThan(0);
      }
    }
  });

  it('all bundles have unique slotKey values within their slots', () => {
    for (const bundle of BUNDLE_CATALOG) {
      const slotKeys = bundle.slots.map((s) => s.slotKey);
      const uniqueKeys = new Set(slotKeys);
      expect(uniqueKeys.size, `bundle "${bundle.id}" has duplicate slotKeys: ${slotKeys.join(', ')}`).toBe(
        slotKeys.length
      );
    }
  });

  it('all bundles have a valid category', () => {
    const validCategories = ['loadout', 'armor', 'melee-weapon', 'ranged-weapon', 'pack', 'gear'] as const;
    for (const bundle of BUNDLE_CATALOG) {
      expect(validCategories, `bundle "${bundle.id}" has invalid category "${bundle.category}"`).toContain(
        bundle.category
      );
    }
  });
});

describe('getBundleDef', () => {
  it('returns the correct bundle for a known id', () => {
    const bundle = getBundleDef('fighter-chainmail');
    expect(bundle).toBeDefined();
    expect(bundle?.id).toBe('fighter-chainmail');
    expect(bundle?.category).toBe('loadout');
    expect(bundle?.contents).toHaveLength(1);
    expect(bundle?.contents[0].itemId).toBe('chain-mail');
  });

  it('returns undefined for an unknown id', () => {
    expect(getBundleDef('nonexistent-bundle')).toBeUndefined();
  });
});

describe('requireBundleDef', () => {
  it('returns the bundle for a known id', () => {
    const bundle = requireBundleDef('fighter-archer-kit');
    expect(bundle.id).toBe('fighter-archer-kit');
    expect(bundle.category).toBe('loadout');
    expect(bundle.contents).toHaveLength(3);
  });

  it('throws for an unknown id', () => {
    expect(() => requireBundleDef('nonexistent-bundle')).toThrow('Unknown bundle id');
  });
});

describe('rogue bundles', () => {
  it('rogue-loadout contains leather, dagger x2, thieves-tools', () => {
    const result = resolveBundleRef('rogue-loadout');
    expect(result.kind).toBe('bundle');
    const contents = result.contents;
    expect(contents.find((c) => c.itemId === 'leather')?.quantity).toBe(1);
    expect(contents.find((c) => c.itemId === 'dagger')?.quantity).toBe(2);
    expect(contents.find((c) => c.itemId === 'thieves-tools')?.quantity).toBe(1);
  });

  it('rogue-rapier contains rapier x1', () => {
    const result = resolveBundleRef('rogue-rapier');
    expect(result.kind).toBe('bundle');
    expect(result.contents).toHaveLength(1);
    expect(result.contents[0].itemId).toBe('rapier');
    expect(result.contents[0].quantity).toBe(1);
  });

  it('rogue-shortsword-melee contains shortsword x1', () => {
    const result = resolveBundleRef('rogue-shortsword-melee');
    expect(result.kind).toBe('bundle');
    expect(result.contents).toHaveLength(1);
    expect(result.contents[0].itemId).toBe('shortsword');
    expect(result.contents[0].quantity).toBe(1);
  });

  it('rogue-shortbow-kit contains shortbow x1 and arrows-20 x1', () => {
    const result = resolveBundleRef('rogue-shortbow-kit');
    expect(result.kind).toBe('bundle');
    const ids = result.contents.map((c) => c.itemId);
    expect(ids).toContain('shortbow');
    expect(ids).toContain('arrows-20');
    expect(result.contents.find((c) => c.itemId === 'shortbow')?.quantity).toBe(1);
    expect(result.contents.find((c) => c.itemId === 'arrows-20')?.quantity).toBe(1);
  });

  it('rogue-shortsword-ranged contains shortsword x1', () => {
    const result = resolveBundleRef('rogue-shortsword-ranged');
    expect(result.kind).toBe('bundle');
    expect(result.contents).toHaveLength(1);
    expect(result.contents[0].itemId).toBe('shortsword');
    expect(result.contents[0].quantity).toBe(1);
  });
});

describe('resolveBundleRef', () => {
  it('resolves a fixed bundle id to its contents with kind "bundle"', () => {
    const result = resolveBundleRef('fighter-archer-kit');
    expect(result.kind).toBe('bundle');
    expect(result.contents).toHaveLength(3);
    expect(result.contents.map((c) => c.itemId)).toContain('longbow');
  });

  it('resolves a slotted bundle id, returning only the fixed contents (ignores slots)', () => {
    // martial-weapon-and-shield has zero fixed items and two slots (weapon + shield).
    // resolveBundleRef returns only the fixed contents; slot resolution lives in the resolver.
    const result = resolveBundleRef('martial-weapon-and-shield');
    expect(result.kind).toBe('bundle');
    expect(result.contents).toHaveLength(0);
    const bundle = getBundleDef('martial-weapon-and-shield');
    expect(bundle?.slots).toHaveLength(2);
  });

  it('resolves a pack item id to its contents with kind "pack"', () => {
    const result = resolveBundleRef('dungeoneers-pack');
    expect(result.kind).toBe('pack');
    expect(result.contents.length).toBeGreaterThan(0);
    expect(result.contents.map((c) => c.itemId)).toContain('backpack');
  });

  it('resolves explorers-pack to contents with kind "pack"', () => {
    const result = resolveBundleRef('explorers-pack');
    expect(result.kind).toBe('pack');
    expect(result.contents.map((c) => c.itemId)).toContain('bedroll');
  });

  it('throws for an unknown id', () => {
    expect(() => resolveBundleRef('completely-unknown')).toThrow('Unknown bundle or pack id');
  });

  // Spot checks for each Fighter bundle
  it('fighter-chainmail contains chain-mail', () => {
    const result = resolveBundleRef('fighter-chainmail');
    expect(result.contents[0].itemId).toBe('chain-mail');
    expect(result.contents[0].quantity).toBe(1);
  });

  it('fighter-archer-kit contains leather, longbow, arrows-20', () => {
    const result = resolveBundleRef('fighter-archer-kit');
    const ids = result.contents.map((c) => c.itemId);
    expect(ids).toContain('leather');
    expect(ids).toContain('longbow');
    expect(ids).toContain('arrows-20');
  });

  it('two-martial-weapons has no fixed contents (two slots instead)', () => {
    const result = resolveBundleRef('two-martial-weapons');
    expect(result.kind).toBe('bundle');
    expect(result.contents).toHaveLength(0);
    const bundle = getBundleDef('two-martial-weapons');
    expect(bundle?.slots).toHaveLength(2);
  });

  it('light-crossbow-kit contains light-crossbow and bolts-20', () => {
    const result = resolveBundleRef('light-crossbow-kit');
    const ids = result.contents.map((c) => c.itemId);
    expect(ids).toContain('light-crossbow');
    expect(ids).toContain('bolts-20');
  });

  it('two-handaxes contains handaxe with quantity 2', () => {
    const result = resolveBundleRef('two-handaxes');
    expect(result.contents[0].itemId).toBe('handaxe');
    expect(result.contents[0].quantity).toBe(2);
  });
});

describe('Bard starting equipment (SRD 5.2.1 Option A)', () => {
  it('bard-loadout holds Leather Armor, 2 Daggers and an Entertainer’s Pack, plus one instrument slot', () => {
    const bundle = requireBundleDef('bard-loadout');
    expect(bundle.contents).toEqual([
      { itemId: 'leather', quantity: 1 },
      { itemId: 'dagger', quantity: 2 },
      { itemId: 'entertainers-pack', quantity: 1 },
    ]);
    expect(bundle.slots).toEqual([{ slotKey: 'instrument', quantity: 1, filter: { kind: 'instrument' } }]);
  });

  it('the instrument slot offers the ten SRD musical instruments', () => {
    expect(getItemsForSlot({ kind: 'instrument' }).map((i) => i.id)).toEqual([
      'bagpipes',
      'drum',
      'dulcimer',
      'flute',
      'horn',
      'lute',
      'lyre',
      'panflute',
      'shawm',
      'viol',
    ]);
  });

  it('the Entertainer’s Pack resolves to its SRD contents and every item exists', () => {
    const { contents, kind } = resolveBundleRef('entertainers-pack');
    expect(kind).toBe('pack');
    expect(contents.map((c) => c.itemId)).toEqual([
      'backpack',
      'bedroll',
      'bell',
      'bullseye-lantern',
      'costume',
      'mirror',
      'oil-flasks-2',
      'rations-1',
      'tinderbox',
      'waterskin',
    ]);
    for (const c of contents) expect(getItemDef(c.itemId)).toBeDefined();
    // 3 costumes, 8 flasks of oil (4 × 2), 9 days of rations
    const qty = Object.fromEntries(contents.map((c) => [c.itemId, c.quantity]));
    expect([qty.costume, qty['oil-flasks-2'] * 2, qty['rations-1']]).toEqual([3, 8, 9]);
  });
});

describe('Cleric starting equipment (SRD 5.2.1 Option A)', () => {
  it('cleric-loadout holds Chain Shirt, Shield, Mace, Holy Symbol and a Priest’s Pack', () => {
    expect(requireBundleDef('cleric-loadout').contents.map((c) => c.itemId)).toEqual([
      'chain-shirt',
      'shield',
      'mace',
      'holy-symbol',
      'priests-pack',
    ]);
  });

  it('the Priest’s Pack resolves to its SRD contents and every item exists', () => {
    const { contents } = resolveBundleRef('priests-pack');
    expect(contents.map((c) => c.itemId)).toEqual([
      'backpack',
      'blanket',
      'holy-water',
      'lamp',
      'rations-1',
      'robe',
      'tinderbox',
    ]);
    for (const c of contents) expect(getItemDef(c.itemId)).toBeDefined();
    expect(contents.find((c) => c.itemId === 'rations-1')?.quantity).toBe(7);
  });
});

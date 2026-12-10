import { describe, it, expect } from 'vitest';
import { findChoiceGrantLevel } from '@/lib/choice-grant-level';

describe('findChoiceGrantLevel', () => {
  it.each([
    ['skill-choice:class:barbarian:0', { classId: 'barbarian', classLevel: 1 }],
    ['skill-choice:class:barbarian:1', { classId: 'barbarian', classLevel: 3 }],
    ['weapon-mastery-choice:class:barbarian:1', { classId: 'barbarian', classLevel: 4 }],
    ['weapon-mastery-choice:class:barbarian:2', { classId: 'barbarian', classLevel: 10 }],
    ['expertise-choice:class:ranger:0', { classId: 'ranger', classLevel: 9 }],
    ['feat-choice:class:wizard:19', { classId: 'wizard', classLevel: 19 }],
  ])('%s → %j', (key, expected) => {
    expect(findChoiceGrantLevel(key)).toEqual(expected);
  });

  it('finds choices nested in a feature-choice option', () => {
    // Druid Primal Order (L1) options carry their own grants.
    const result = findChoiceGrantLevel('feature-choice:class:druid:0');
    expect(result).toEqual({ classId: 'druid', classLevel: 1 });
  });

  it.each(['skill-choice:species:human:0', 'asi:background:soldier:0', 'skill-choice:class:barbarian:99'])(
    'returns null for %s',
    (key) => {
      expect(findChoiceGrantLevel(key)).toBeNull();
    }
  );
});

describe('class-origin choice keys are unique within a class and its subclasses', () => {
  // findChoiceGrantLevel returns the first declaration it finds, so a key declared twice (for
  // example by two subclasses at different levels) would be stored on the wrong row.
  it('no class-origin key is declared twice', async () => {
    const { CLASS_SOURCES } = await import('@/lib/sources/classes');
    const { SUBCLASS_IDS_BY_CLASS, SUBCLASS_SOURCES } = await import('@/lib/sources/subclasses');
    const collect = (grants: readonly import('@/types/grants').Grant[], out: string[]) => {
      for (const g of grants) {
        if ('key' in g) out.push(g.key);
        if (g.type === 'feature-choice') for (const o of g.options) collect(o.grants, out);
      }
    };
    for (const cls of CLASS_SOURCES) {
      const keys: string[] = [];
      for (const lv of cls.levels) collect(lv.grants, keys);
      const classKeys = new Set(keys);
      expect(classKeys.size).toBe(keys.length);
      const bySubclass = new Map<string, string>();
      for (const sub of SUBCLASS_IDS_BY_CLASS[cls.id]) {
        const subKeys: string[] = [];
        for (const f of SUBCLASS_SOURCES[sub].features) collect(f.grants, subKeys);
        for (const k of subKeys.filter((k) => k.includes(':class:'))) {
          expect(classKeys.has(k), `${sub} reuses class key ${k}`).toBe(false);
          expect(bySubclass.get(k), `${k} declared by ${bySubclass.get(k)} and ${sub}`).toBeUndefined();
          bySubclass.set(k, sub);
        }
      }
    }
  });
});

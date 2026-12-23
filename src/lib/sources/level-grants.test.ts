import { describe, it, expect, vi } from 'vitest';
import { getGrantsForLevel } from '@/lib/sources/level-grants';
import { getLogger } from '@/lib/logger';
import type { ClassId } from '@/lib/dnd-helpers';

describe('getGrantsForLevel', () => {
  it('returns subclass grant for fighter level 3', () => {
    const preview = getGrantsForLevel('fighter', 3, null);
    expect(preview.classGrants).toHaveLength(1);
    expect(preview.classGrants[0].type).toBe('subclass');
    expect(preview.subclassGrants).toHaveLength(0);
  });

  it('returns ASI, companion feat-choice, and weapon-mastery-choice grants for fighter level 4', () => {
    const preview = getGrantsForLevel('fighter', 4, null);
    // ASI + companion feat-choice + weapon-mastery-choice = 3 grants
    expect(preview.classGrants).toHaveLength(3);
    expect(preview.classGrants.some((g) => g.type === 'asi')).toBe(true);
    expect(preview.classGrants.some((g) => g.type === 'feat-choice')).toBe(true);
    expect(preview.classGrants.some((g) => g.type === 'weapon-mastery-choice')).toBe(true);
  });

  it('returns ASI and companion feat-choice grants for fighter level 6', () => {
    const preview = getGrantsForLevel('fighter', 6, null);
    // ASI + companion feat-choice = 2 grants
    expect(preview.classGrants).toHaveLength(2);
    expect(preview.classGrants.some((g) => g.type === 'asi')).toBe(true);
    expect(preview.classGrants.some((g) => g.type === 'feat-choice')).toBe(true);
  });

  it('returns subclass feature grants when subclass is chosen', () => {
    const preview = getGrantsForLevel('fighter', 3, 'champion');
    expect(preview.classGrants).toHaveLength(1);
    expect(preview.classGrants[0].type).toBe('subclass');
    expect(preview.subclassGrants).toHaveLength(2);
    expect(preview.subclassGrants[0].type).toBe('feature');
  });

  it('returns empty grants for out-of-range level', () => {
    const preview = getGrantsForLevel('fighter', 25, null);
    expect(preview.classGrants).toHaveLength(0);
    expect(preview.subclassGrants).toHaveLength(0);
  });

  it('returns empty grants for empty level (fighter level 7)', () => {
    const preview = getGrantsForLevel('fighter', 7, null);
    expect(preview.classGrants).toHaveLength(0);
  });

  it('returns subclass feature at higher level with subclass chosen', () => {
    const preview = getGrantsForLevel('fighter', 7, 'champion');
    expect(preview.classGrants).toHaveLength(0);
    expect(preview.subclassGrants).toHaveLength(2);
    expect(preview.subclassGrants[0].type).toBe('feature');
    expect(preview.subclassGrants[1].type).toBe('fighting-style-choice');
  });

  it('returns empty subclass grants when subclassId belongs to a different class', () => {
    // Regression guard: cross-class subclassId must not return another class's grants.
    // thief has 2 feature grants at level 3; without the SUBCLASS_IDS_BY_CLASS guard,
    // getGrantsForLevel('fighter', 3, 'thief') would silently return them.
    const preview = getGrantsForLevel('fighter', 3, 'thief');
    expect(preview.subclassGrants).toHaveLength(0);
  });

  it('returns empty grants and warns for unknown classId', () => {
    const logger = getLogger('sources.level-grants');
    const warnSpy = vi.spyOn(logger, 'warn');

    const preview = getGrantsForLevel('unknown-class' as ClassId, 1, null);

    expect(preview.classGrants).toHaveLength(0);
    expect(preview.subclassGrants).toHaveLength(0);
    expect(warnSpy).toHaveBeenCalledOnce();
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('unknown-class'));
  });
});

// #308: leveling a Bard to 10 (second Expertise) offered a subclass change. A subclass pick
// must only ever come from the level that grants it (class level 3 for every class).
describe('subclass choice appears only at class level 3', () => {
  const CLASS_IDS: readonly ClassId[] = [
    'barbarian',
    'bard',
    'cleric',
    'druid',
    'fighter',
    'monk',
    'paladin',
    'ranger',
    'rogue',
    'sorcerer',
    'warlock',
    'wizard',
  ];
  it.each(CLASS_IDS)('%s', (classId) => {
    const levels: number[] = [];
    for (let level = 1; level <= 20; level++) {
      const { classGrants, subclassGrants } = getGrantsForLevel(classId, level, null);
      if ([...classGrants, ...subclassGrants].some((g) => g.type === 'subclass')) levels.push(level);
    }
    expect(levels).toEqual([3]);
  });
});

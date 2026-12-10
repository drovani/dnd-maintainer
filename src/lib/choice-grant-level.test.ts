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

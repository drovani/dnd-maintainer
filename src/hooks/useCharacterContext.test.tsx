import { findChoiceGrantLevel } from '@/lib/choice-grant-level';
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { CharacterProvider, useCharacterContext, resolveChoiceSequence } from '@/hooks/useCharacterContext';
import type { BuildLevelRow } from '@/lib/build-reconstruction';
import type { Character } from '@/types/database';
import type { ChoiceKey } from '@/types/choices';
import type { ReactNode } from 'react';

// ---------------------------------------------------------------------------
// resolveChoiceSequence — pure function tests
// ---------------------------------------------------------------------------

const creationRow: BuildLevelRow = {
  sequence: 0,
  base_abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
  ability_method: 'standard-array',
  class_id: null,
  class_level: null,
  subclass_id: null,
  asi_allocation: null,
  feat_id: null,
  hp_roll: null,
  choices: null,
  deleted_at: null,
};

const fighterLevel1: BuildLevelRow = {
  sequence: 1,
  base_abilities: null,
  ability_method: null,
  class_id: 'fighter',
  class_level: 1,
  subclass_id: null,
  asi_allocation: null,
  feat_id: null,
  hp_roll: null,
  choices: null,
  deleted_at: null,
};

const wizardLevel2: BuildLevelRow = {
  sequence: 2,
  base_abilities: null,
  ability_method: null,
  class_id: 'wizard',
  class_level: 1,
  subclass_id: null,
  asi_allocation: null,
  feat_id: null,
  hp_roll: null,
  choices: null,
  deleted_at: null,
};

const rows = [creationRow, fighterLevel1, wizardLevel2] as const;

describe('resolveChoiceSequence', () => {
  it('routes species choices to sequence 0', () => {
    expect(resolveChoiceSequence('language-choice:species:human:0', rows)).toBe(0);
  });

  it('routes background choices to sequence 0', () => {
    expect(resolveChoiceSequence('skill-choice:background:soldier:0', rows)).toBe(0);
  });

  it('routes feat (origin feat) choices to sequence 0', () => {
    // Regression: a feat-origin key carries a feat id ("skilled"), not a class id. It used to
    // fall through to the class branch and throw `No active level row found for class "skilled"`.
    expect(resolveChoiceSequence('skill-choice:feat:skilled:0', rows)).toBe(0);
  });

  it('routes class choices to the matching level row', () => {
    expect(resolveChoiceSequence('skill-choice:class:fighter:0', rows)).toBe(1);
  });

  it('routes class choices to correct row in multiclass', () => {
    expect(resolveChoiceSequence('skill-choice:class:wizard:0', rows)).toBe(2);
  });

  it('throws when class has no matching active level row', () => {
    expect(() => resolveChoiceSequence('skill-choice:class:rogue:0', rows)).toThrow('No active level row found');
  });

  it('throws for unknown origins', () => {
    expect(() => resolveChoiceSequence('skill-choice:unknown:foo:0', rows)).toThrow('Invalid choice key origin');
  });

  it('returns the parent class level row sequence for a subclass-origin key', () => {
    // collegelore is a bard subclass; rows has no bard row so we need a bard row
    const bardLevel3: BuildLevelRow = {
      sequence: 3,
      base_abilities: null,
      ability_method: null,
      class_id: 'bard',
      class_level: 3,
      subclass_id: 'collegelore',
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const rowsWithBard = [...rows, bardLevel3] as const;
    expect(resolveChoiceSequence('skill-choice:subclass:collegelore:0', rowsWithBard)).toBe(3);
  });

  it('throws when no active level row exists for the parent class of the subclass', () => {
    // feywanderer is a ranger subclass; rows has no ranger row
    expect(() => resolveChoiceSequence('skill-choice:subclass:feywanderer:0', rows)).toThrow(
      'No active level row found for parent class "ranger"'
    );
  });

  it('resolves a known subclass id to its parent class via subclass-origin key', () => {
    // greatoldonepatron is a warlock subclass
    const warlockLevel3: BuildLevelRow = {
      sequence: 3,
      base_abilities: null,
      ability_method: null,
      class_id: 'warlock',
      class_level: 3,
      subclass_id: 'greatoldonepatron',
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const rowsWithWarlock = [...rows, warlockLevel3] as const;
    expect(resolveChoiceSequence('skill-choice:subclass:greatoldonepatron:1', rowsWithWarlock)).toBe(3);
  });

  it('throws "Unknown subclass" for an unrecognized subclass id', () => {
    expect(() => resolveChoiceSequence('skill-choice:subclass:notasubclass:0', rows)).toThrow('Unknown subclass');
  });
});

describe('resolveChoiceSequence — choices live on the row of the level that granted them', () => {
  const barbRow = (sequence: number, classLevel: number, deleted = false): BuildLevelRow => ({
    ...fighterLevel1,
    sequence,
    class_id: 'barbarian',
    class_level: classLevel,
    deleted_at: deleted ? '2026-01-01T00:00:00Z' : null,
  });
  const barbRows = [creationRow, barbRow(1, 1), barbRow(2, 2), barbRow(3, 3), barbRow(4, 4)];

  it('stores the level-3 Primal Knowledge skill choice on the level-3 row', () => {
    expect(resolveChoiceSequence('skill-choice:class:barbarian:1', barbRows)).toBe(3);
  });

  it('stores the level-4 weapon mastery choice on the level-4 row', () => {
    expect(resolveChoiceSequence('weapon-mastery-choice:class:barbarian:1', barbRows)).toBe(4);
  });

  it('keeps level-1 choices on the level-1 row', () => {
    expect(resolveChoiceSequence('skill-choice:class:barbarian:0', barbRows)).toBe(1);
  });

  it('falls back to the first active row when the granting level row is soft-deleted', () => {
    const rowsWithDeleted = [creationRow, barbRow(1, 1), barbRow(2, 2), barbRow(3, 3, true)];
    expect(resolveChoiceSequence('skill-choice:class:barbarian:1', rowsWithDeleted)).toBe(1);
  });

  it('finds subclass-declared class-origin choices at the subclass feature level (Champion)', () => {
    const fighterRows = [
      creationRow,
      ...Array.from({ length: 10 }, (_, i) => ({ ...fighterLevel1, sequence: i + 1, class_level: i + 1 })),
    ];
    // The Champion's Additional Fighting Style uses a class-origin key on a subclass grant.
    const grantLevel = findChoiceGrantLevel('fighting-style-choice:class:fighter:1');
    expect(grantLevel).toEqual({ classId: 'fighter', classLevel: expect.any(Number) });
    expect(resolveChoiceSequence('fighting-style-choice:class:fighter:1', fighterRows)).toBe(grantLevel?.classLevel);
    expect(grantLevel?.classLevel).toBeGreaterThan(1);
  });
});

// ---------------------------------------------------------------------------
// CharacterProvider — integration tests
// ---------------------------------------------------------------------------

function buildSeedCharacter(overrides: Partial<Character> = {}): Character {
  return {
    id: 'test-char',
    slug: 'test-character-test',
    previous_slugs: [],
    campaign_id: 'test-campaign',
    name: 'Test Character',
    player_name: null,
    character_type: 'pc',
    species: 'human',
    class: 'fighter',
    subclass: null,
    level: 1,
    background: 'soldier',
    alignment: 'n',
    gender: null,
    size: null,
    age: null,
    height: null,
    weight: null,
    eye_color: null,
    hair_color: null,
    skin_color: null,
    hit_points_max: null,
    armor_class: null,
    speed: null,
    proficiency_bonus: null,
    personality_traits: null,
    ideals: null,
    bonds: null,
    flaws: null,
    appearance: null,
    backstory: null,
    notes: null,
    portrait_url: null,
    is_active: true,
    status: 'draft',
    created_at: '',
    updated_at: '',
    weapon_masteries: null,
    heroic_inspiration: false,
    exhaustion_level: 0 as const,
    conditions: [],
    hit_dice_used: null,
    spell_slots_used: null,
    rest_choices: null,
    ...overrides,
  };
}

function createWrapper(character: Character, initialRows: BuildLevelRow[] = [], initialEquippedItems: string[] = []) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <CharacterProvider
        initialCharacter={character}
        initialRows={initialRows}
        initialEquippedItems={initialEquippedItems}
      >
        {children}
      </CharacterProvider>
    );
  };
}

describe('CharacterProvider', () => {
  it('seeds a creation row if none exists', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, []),
    });

    expect(result.current.rows).toHaveLength(1);
    expect(result.current.rows[0].sequence).toBe(0);
  });

  it('preserves existing creation row', () => {
    const character = buildSeedCharacter();
    const existingCreation: BuildLevelRow = {
      ...creationRow,
      base_abilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    };
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [existingCreation]),
    });

    expect(result.current.rows).toHaveLength(1);
    expect(result.current.rows[0].base_abilities?.str).toBe(15);
  });

  it('updateCharacter sets species and auto-updates size', () => {
    const character = buildSeedCharacter({ species: null, size: null });
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, []),
    });

    act(() => {
      result.current.updateCharacter({ species: 'human' });
    });

    expect(result.current.character.species).toBe('human');
    expect(result.current.character.size).toBe('medium');
    expect(result.current.isDirty).toBe(true);
  });

  it('levelUp adds a new level row with correct sequence', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow]),
    });

    act(() => {
      result.current.levelUp('fighter', null);
    });

    const levelRows = result.current.rows.filter((r) => r.sequence !== 0);
    expect(levelRows).toHaveLength(1);
    expect(levelRows[0].class_id).toBe('fighter');
    expect(levelRows[0].class_level).toBe(1);
    expect(levelRows[0].sequence).toBe(1);
  });

  it('levelDown soft-deletes the highest-sequence active level row', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    expect(result.current.rows).toHaveLength(2);

    act(() => {
      result.current.levelDown();
    });

    // Row count unchanged — row is soft-deleted, not removed
    expect(result.current.rows).toHaveLength(2);
    const levelRow = result.current.rows.find((r) => r.sequence === 1);
    expect(levelRow?.deleted_at).toBeTruthy();
    expect(result.current.isDirty).toBe(true);
  });

  it('levelDown does not affect creation row', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow]),
    });

    act(() => {
      result.current.levelDown();
    });

    // No level rows to soft-delete — creation row untouched
    expect(result.current.rows).toHaveLength(1);
    expect(result.current.rows[0].sequence).toBe(0);
    expect(result.current.rows[0].deleted_at).toBeNull();
  });

  it('hasDeletedRows is true after levelDown and false when no soft-deleted rows exist', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    expect(result.current.hasDeletedRows).toBe(false);

    act(() => {
      result.current.levelDown();
    });

    expect(result.current.hasDeletedRows).toBe(true);
  });

  it('undoLevelDown clears deleted_at on the most recently soft-deleted row', () => {
    const character = buildSeedCharacter();
    const fighterLevel2: BuildLevelRow = {
      sequence: 2,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 2,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1, fighterLevel2]),
    });

    act(() => {
      result.current.levelDown();
    });

    // sequence 2 should be soft-deleted
    expect(result.current.rows.find((r) => r.sequence === 2)?.deleted_at).toBeTruthy();
    expect(result.current.hasDeletedRows).toBe(true);

    act(() => {
      result.current.undoLevelDown();
    });

    // sequence 2 should be restored
    expect(result.current.rows.find((r) => r.sequence === 2)?.deleted_at).toBeFalsy();
    expect(result.current.hasDeletedRows).toBe(false);
  });

  it('undoLevelDown is a no-op when no soft-deleted rows exist', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    const rowsBefore = result.current.rows;

    act(() => {
      result.current.undoLevelDown();
    });

    expect(result.current.rows).toEqual(rowsBefore);
  });

  it('nextRestoreLevel returns level+1 after levelDown and null after undoLevelDown', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    // Before soft-delete: no deleted rows, so nextRestoreLevel is null
    expect(result.current.nextRestoreLevel).toBeNull();

    act(() => {
      result.current.levelDown();
    });

    // After levelDown: level is 0, nextRestoreLevel should be 1 (level + 1)
    expect(result.current.level).toBe(0);
    expect(result.current.nextRestoreLevel).toBe(1);

    act(() => {
      result.current.undoLevelDown();
    });

    // After undoLevelDown: restored, so nextRestoreLevel is null again
    expect(result.current.level).toBe(1);
    expect(result.current.nextRestoreLevel).toBeNull();
  });

  it('makeChoice targeting a soft-deleted level row fails gracefully', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    // Soft-delete the fighter row
    act(() => {
      result.current.levelDown();
    });

    expect(result.current.rows.find((r) => r.sequence === 1)?.deleted_at).toBeTruthy();

    const rowsBefore = result.current.rows;

    // Attempt a class-scoped choice targeting the now-deleted fighter row.
    // resolveChoiceSequence filters for deleted_at == null, so it will throw
    // (no active level row for 'fighter'), and makeChoice should be a no-op.
    act(() => {
      result.current.makeChoice('skill-choice:class:fighter:0', {
        type: 'skill-choice',
        skills: ['athletics'],
      });
    });

    // Rows should be unchanged — the choice must not have been applied
    expect(result.current.rows).toEqual(rowsBefore);
  });

  it('levelUp restores a soft-deleted row instead of appending a new one', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    act(() => {
      result.current.levelDown();
    });

    expect(result.current.rows).toHaveLength(2);
    expect(result.current.rows.find((r) => r.sequence === 1)?.deleted_at).toBeTruthy();

    act(() => {
      result.current.levelUp('fighter', 8);
    });

    // Should still be 2 rows (restored, not appended)
    expect(result.current.rows).toHaveLength(2);
    const restoredRow = result.current.rows.find((r) => r.sequence === 1);
    expect(restoredRow?.deleted_at).toBeFalsy();
    expect(restoredRow?.hp_roll).toBe(8);
  });

  it('levelUp clears choices on restored soft-deleted row so user gets fresh prompts', () => {
    const fighterLevel3WithSubclass: BuildLevelRow = {
      sequence: 3,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 3,
      subclass_id: 'champion',
      asi_allocation: null,
      feat_id: null,
      hp_roll: 6,
      choices: null,
      deleted_at: null,
    };
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1, fighterLevel3WithSubclass]),
    });

    // Soft-delete level 3
    act(() => {
      result.current.levelDown();
    });
    expect(result.current.rows.find((r) => r.sequence === 3)?.deleted_at).toBeTruthy();

    // Restore it
    act(() => {
      result.current.levelUp('fighter', 5);
    });

    const restored = result.current.rows.find((r) => r.sequence === 3);
    expect(restored?.deleted_at).toBeNull();
    expect(restored?.hp_roll).toBe(5);
    expect(restored?.subclass_id).toBeNull();
    expect(restored?.asi_allocation).toBeNull();
    expect(restored?.choices).toBeNull();
  });

  it('build reconstruction excludes soft-deleted rows', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    // Before levelDown: build should reflect 1 level
    expect(result.current.build?.levels).toHaveLength(1);

    act(() => {
      result.current.levelDown();
    });

    // After soft-delete: build should reflect 0 levels (deleted row excluded)
    expect(result.current.build?.levels).toHaveLength(0);
  });

  it('makeChoice with subclass decision sets subclass_id on the Fighter L3 row', () => {
    const character = buildSeedCharacter();
    const fighterLevel2: BuildLevelRow = {
      sequence: 2,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 2,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const fighterLevel3: BuildLevelRow = {
      sequence: 3,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 3,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1, fighterLevel2, fighterLevel3]),
    });

    act(() => {
      result.current.makeChoice('subclass:class:fighter:0', {
        type: 'subclass',
        subclassId: 'champion',
      });
    });

    // subclass_id should be set on the Fighter L3 row (sequence 3)
    const l3Row = result.current.rows.find((r) => r.sequence === 3);
    expect(l3Row?.subclass_id).toBe('champion');
  });

  it('makeChoice with asi decision sets asi_allocation on the Fighter L4 row', () => {
    const character = buildSeedCharacter();
    const fighterLevel2: BuildLevelRow = {
      sequence: 2,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 2,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const fighterLevel3: BuildLevelRow = {
      sequence: 3,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 3,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const fighterLevel4: BuildLevelRow = {
      sequence: 4,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 4,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1, fighterLevel2, fighterLevel3, fighterLevel4]),
    });

    act(() => {
      result.current.makeChoice('asi:class:fighter:0', {
        type: 'asi',
        allocation: { str: 2 },
      });
    });

    // asi_allocation should be set on the Fighter L4 row (sequence 4)
    const l4Row = result.current.rows.find((r) => r.sequence === 4);
    expect(l4Row?.asi_allocation).toEqual({ str: 2 });
  });

  it('clearChoice for subclass nulls the dedicated column on the correct row', () => {
    const character = buildSeedCharacter();
    const fighterLevel2: BuildLevelRow = {
      sequence: 2,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 2,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const fighterLevel3: BuildLevelRow = {
      sequence: 3,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 3,
      subclass_id: 'champion',
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1, fighterLevel2, fighterLevel3]),
    });

    act(() => {
      result.current.clearChoice('subclass:class:fighter:0');
    });

    const l3Row = result.current.rows.find((r) => r.sequence === 3);
    expect(l3Row?.subclass_id).toBeNull();
  });

  it('clearChoice for ASI nulls the dedicated column on the correct row', () => {
    const character = buildSeedCharacter();
    const fighterLevel2: BuildLevelRow = {
      sequence: 2,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 2,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const fighterLevel3: BuildLevelRow = {
      sequence: 3,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 3,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const fighterLevel4: BuildLevelRow = {
      sequence: 4,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 4,
      subclass_id: null,
      asi_allocation: { str: 2 },
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1, fighterLevel2, fighterLevel3, fighterLevel4]),
    });

    act(() => {
      result.current.clearChoice('asi:class:fighter:0');
    });

    const l4Row = result.current.rows.find((r) => r.sequence === 4);
    expect(l4Row?.asi_allocation).toBeNull();
  });

  it('levelUp with class mismatch on soft-deleted row appends a new row', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    // Soft-delete the fighter row
    act(() => {
      result.current.levelDown();
    });
    expect(result.current.rows.find((r) => r.sequence === 1)?.deleted_at).toBeTruthy();

    // Level up as wizard — should NOT restore the fighter row
    act(() => {
      result.current.levelUp('wizard', 6);
    });

    // Fighter row remains soft-deleted, new wizard row appended
    expect(result.current.rows).toHaveLength(3);
    expect(result.current.rows.find((r) => r.sequence === 1)?.deleted_at).toBeTruthy();
    const wizardRow = result.current.rows.find((r) => r.sequence === 2);
    expect(wizardRow?.class_id).toBe('wizard');
    expect(wizardRow?.deleted_at).toBeNull();
    expect(wizardRow?.class_level).toBe(1);
  });

  it('does not level past 20 (max level guard)', () => {
    const character = buildSeedCharacter();
    const levelRows: BuildLevelRow[] = Array.from({ length: 20 }, (_, i) => ({
      sequence: i + 1,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: i + 1,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: i === 0 ? null : 6,
      choices: null,
      deleted_at: null,
    }));
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, ...levelRows]),
    });

    expect(result.current.level).toBe(20);

    act(() => {
      result.current.levelUp('fighter', 6);
    });

    // Still 20 — no new row added
    expect(result.current.level).toBe(20);
  });

  it('makeChoice stores decision on the correct row', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    act(() => {
      result.current.makeChoice('skill-choice:class:fighter:0', {
        type: 'skill-choice',
        skills: ['athletics', 'perception'],
      });
    });

    // Should be stored on the fighter level row (sequence 1)
    const levelRow = result.current.rows.find((r) => r.sequence === 1);
    expect(levelRow?.choices).toHaveProperty('skill-choice:class:fighter:0');
  });

  it('makeChoice stores race choices on creation row', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    act(() => {
      result.current.makeChoice('language-choice:species:human:0', {
        type: 'language-choice',
        languages: ['elvish'],
      });
    });

    const creationRowResult = result.current.rows.find((r) => r.sequence === 0);
    expect(creationRowResult?.choices).toHaveProperty('language-choice:species:human:0');
  });

  it('clearChoice removes decision from the correct row', () => {
    const character = buildSeedCharacter();
    const creationWithChoice: BuildLevelRow = {
      ...creationRow,
      choices: {
        'language-choice:species:human:0': { type: 'language-choice', languages: ['elvish'] },
      },
    };
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationWithChoice, fighterLevel1]),
    });

    act(() => {
      result.current.clearChoice('language-choice:species:human:0');
    });

    const creationRowResult = result.current.rows.find((r) => r.sequence === 0);
    expect(creationRowResult?.choices).not.toHaveProperty('language-choice:species:human:0');
  });

  it('makeChoice merges bundle-choice slotPicks when the bundleId matches the existing decision', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    // First pick: only weapon-1 is chosen
    act(() => {
      result.current.makeChoice('bundle-choice:class:fighter:1', {
        type: 'bundle-choice',
        bundleId: 'two-martial-weapons',
        slotPicks: { 'weapon-1': 'flail' },
      });
    });

    // Second pick: only weapon-2 is chosen — must NOT overwrite weapon-1
    act(() => {
      result.current.makeChoice('bundle-choice:class:fighter:1', {
        type: 'bundle-choice',
        bundleId: 'two-martial-weapons',
        slotPicks: { 'weapon-2': 'battleaxe' },
      });
    });

    const levelRow = result.current.rows.find((r) => r.sequence === 1);
    const decision = levelRow?.choices?.['bundle-choice:class:fighter:1'] as
      | { type: 'bundle-choice'; bundleId: string; slotPicks: Record<string, string> }
      | undefined;
    expect(decision?.bundleId).toBe('two-martial-weapons');
    expect(decision?.slotPicks).toEqual({ 'weapon-1': 'flail', 'weapon-2': 'battleaxe' });
  });

  it('makeChoice resets slotPicks when the bundleId changes', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    // Pick "two martial weapons" and fill both slots
    act(() => {
      result.current.makeChoice('bundle-choice:class:fighter:1', {
        type: 'bundle-choice',
        bundleId: 'two-martial-weapons',
        slotPicks: { 'weapon-1': 'flail', 'weapon-2': 'battleaxe' },
      });
    });

    // Switch to "a martial weapon and a shield" — ChoicePicker sends empty slotPicks
    act(() => {
      result.current.makeChoice('bundle-choice:class:fighter:1', {
        type: 'bundle-choice',
        bundleId: 'martial-weapon-and-shield',
        slotPicks: {},
      });
    });

    const levelRow = result.current.rows.find((r) => r.sequence === 1);
    const decision = levelRow?.choices?.['bundle-choice:class:fighter:1'] as
      | { type: 'bundle-choice'; bundleId: string; slotPicks: Record<string, string> }
      | undefined;
    expect(decision?.bundleId).toBe('martial-weapon-and-shield');
    // Previous weapon-1/weapon-2 picks must be discarded since bundleId changed
    expect(decision?.slotPicks).toEqual({});
  });

  it('makeChoice with malformed key is a no-op', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    const rowsBefore = result.current.rows;

    act(() => {
      result.current.makeChoice('bad-key' as ChoiceKey, { type: 'skill-choice', skills: ['athletics'] });
    });

    // Rows unchanged — choice was not saved
    expect(result.current.rows).toBe(rowsBefore);
    expect(result.current.isDirty).toBe(false);
  });

  it('markSaved clears isDirty', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow]),
    });

    act(() => {
      result.current.updateCharacter({ name: 'New Name' });
    });
    expect(result.current.isDirty).toBe(true);

    act(() => {
      result.current.markSaved();
    });
    expect(result.current.isDirty).toBe(false);
  });

  it('derives build and resolved from valid character data', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    expect(result.current.build).not.toBeNull();
    expect(result.current.resolved).not.toBeNull();
    expect(result.current.buildError).toBeNull();
  });

  it('returns a silent incomplete state (no buildError) when character has no species', () => {
    // Missing species is the normal mid-creation condition — the hook should return
    // { build: null, resolved: null, buildError: null } rather than surfacing an
    // "error" that would render as a red banner in the builder UI.
    const character = buildSeedCharacter({ species: null });
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    expect(result.current.build).toBeNull();
    expect(result.current.resolved).toBeNull();
    expect(result.current.buildError).toBeNull();
  });

  describe('updateCreation', () => {
    it('sets base_abilities on the creation row', () => {
      const character = buildSeedCharacter();
      const { result } = renderHook(() => useCharacterContext(), {
        wrapper: createWrapper(character, [creationRow]),
      });

      act(() => {
        result.current.updateCreation({
          base_abilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
        });
      });

      const creation = result.current.rows.find((r) => r.sequence === 0);
      expect(creation?.base_abilities).toEqual({ str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 });
    });

    it('merges choices with existing choices rather than replacing', () => {
      const character = buildSeedCharacter();
      const creationWithChoice: BuildLevelRow = {
        ...creationRow,
        choices: {
          'language-choice:species:human:0': { type: 'language-choice', languages: ['elvish'] },
        },
      };
      const { result } = renderHook(() => useCharacterContext(), {
        wrapper: createWrapper(character, [creationWithChoice]),
      });

      act(() => {
        result.current.updateCreation({
          choices: {
            'skill-choice:background:soldier:0': { type: 'skill-choice', skills: ['athletics'] },
          },
        });
      });

      const creation = result.current.rows.find((r) => r.sequence === 0);
      // Original choice should still be present
      expect(creation?.choices).toHaveProperty('language-choice:species:human:0');
      // New choice should also be present
      expect(creation?.choices).toHaveProperty('skill-choice:background:soldier:0');
    });

    it('updates auto-seeded creation row with new abilities', () => {
      const character = buildSeedCharacter();
      // Pass only a level row — no creation row at sequence 0.
      // Note: CharacterProvider seeds a creation row normally, so we need to
      // simulate the -1 branch by providing rows that already include sequence 0
      // but then filtering. Instead, we use a level-only row set.
      // Since the provider auto-seeds, we use the hook's updateCreation on an
      // already-seeded provider and verify it works. To test the -1 branch,
      // we need to construct a scenario where the creation row is absent.
      //
      // The provider seeds a creation row if none exists in initialRows.
      // However, updateCreation itself handles the -1 case. We can test it
      // by providing initialRows with only a level row — the provider will
      // seed a creation row, but we can verify updateCreation works on it.
      //
      // Actually, let's test the -1 branch directly by removing the creation row
      // via levelDown-like manipulation. Since there's no direct way, we test
      // the code path by providing an initialRows that the provider would seed,
      // but the actual -1 branch in updateCreation is a safety net. Let's verify
      // the function by checking the row count increases when we call updateCreation
      // on a provider that has no creation row — which requires a workaround.

      // Simplest approach: pass a creation row to avoid seeding, then use the
      // provider normally. The -1 branch is a defensive path. We verify that
      // updateCreation with abilities works correctly regardless.
      const { result } = renderHook(() => useCharacterContext(), {
        wrapper: createWrapper(character, [fighterLevel1]),
      });

      // The provider auto-seeded a creation row, so we have 2 rows
      expect(result.current.rows).toHaveLength(2);

      act(() => {
        result.current.updateCreation({
          base_abilities: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 },
        });
      });

      const creation = result.current.rows.find((r) => r.sequence === 0);
      expect(creation?.base_abilities).toEqual({ str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 });
    });
  });

  describe('replaceLevel', () => {
    it('swaps the class on a level row in a single update', () => {
      const character = buildSeedCharacter();
      const { result } = renderHook(() => useCharacterContext(), {
        wrapper: createWrapper(character, [creationRow, fighterLevel1]),
      });

      act(() => {
        result.current.replaceLevel(1, 'wizard', null);
      });

      const levelRow = result.current.rows.find((r) => r.sequence === 1);
      expect(levelRow?.class_id).toBe('wizard');
      expect(levelRow?.class_level).toBe(1);
      expect(result.current.isDirty).toBe(true);
    });

    it('resets choices on the replaced level row', () => {
      const character = buildSeedCharacter();
      const fighterWithChoices: BuildLevelRow = {
        ...fighterLevel1,
        choices: {
          'skill-choice:class:fighter:0': { type: 'skill-choice', skills: ['athletics'] },
        },
      };
      const { result } = renderHook(() => useCharacterContext(), {
        wrapper: createWrapper(character, [creationRow, fighterWithChoices]),
      });

      act(() => {
        result.current.replaceLevel(1, 'wizard', null);
      });

      const levelRow = result.current.rows.find((r) => r.sequence === 1);
      expect(levelRow?.choices).toBeNull();
    });

    it('sets subclass_id when provided', () => {
      const character = buildSeedCharacter();
      const { result } = renderHook(() => useCharacterContext(), {
        wrapper: createWrapper(character, [creationRow, fighterLevel1]),
      });

      act(() => {
        result.current.replaceLevel(1, 'wizard', 'champion');
      });

      const levelRow = result.current.rows.find((r) => r.sequence === 1);
      expect(levelRow?.class_id).toBe('wizard');
      expect(levelRow?.subclass_id).toBe('champion');
    });

    it('does nothing when sequence does not exist', () => {
      const character = buildSeedCharacter();
      const { result } = renderHook(() => useCharacterContext(), {
        wrapper: createWrapper(character, [creationRow, fighterLevel1]),
      });

      const rowsBefore = result.current.rows;

      act(() => {
        result.current.replaceLevel(99, 'wizard', null);
      });

      // Rows should be unchanged (same references for the row objects)
      expect(result.current.rows).toHaveLength(rowsBefore.length);
      expect(result.current.rows.find((r) => r.sequence === 1)?.class_id).toBe('fighter');
    });
  });

  describe('background ASI choices', () => {
    it('makeChoice stores background ASI in creation row choices JSONB, not asi_allocation column', () => {
      const character = buildSeedCharacter();
      const { result } = renderHook(() => useCharacterContext(), {
        wrapper: createWrapper(character, [creationRow]),
      });

      act(() => {
        result.current.makeChoice('asi:background:soldier:0', {
          type: 'asi',
          allocation: { str: 2, con: 1 },
        });
      });

      const creation = result.current.rows.find((r) => r.sequence === 0);
      // Decision must live in choices JSONB
      expect(creation?.choices).toHaveProperty('asi:background:soldier:0');
      expect(
        (creation?.choices?.['asi:background:soldier:0'] as { allocation?: Record<string, number> })?.allocation
      ).toEqual({
        str: 2,
        con: 1,
      });
      // The dedicated asi_allocation column must NOT be set
      expect(creation?.asi_allocation).toBeNull();
      expect(result.current.isDirty).toBe(true);
    });

    it('clearChoice removes background ASI from creation row choices without toast.error', () => {
      const character = buildSeedCharacter();
      const { result } = renderHook(() => useCharacterContext(), {
        wrapper: createWrapper(character, [creationRow]),
      });

      // First set the decision
      act(() => {
        result.current.makeChoice('asi:background:soldier:0', {
          type: 'asi',
          allocation: { str: 2, con: 1 },
        });
      });

      const creationAfterMake = result.current.rows.find((r) => r.sequence === 0);
      expect(creationAfterMake?.choices).toHaveProperty('asi:background:soldier:0');

      // Now clear it
      act(() => {
        result.current.clearChoice('asi:background:soldier:0');
      });

      const creation = result.current.rows.find((r) => r.sequence === 0);
      expect(creation?.choices).not.toHaveProperty('asi:background:soldier:0');
      expect(result.current.isDirty).toBe(true);
    });
  });

  it('throws when useCharacterContext is used outside provider', () => {
    expect(() => {
      renderHook(() => useCharacterContext());
    }).toThrow('useCharacterContext must be used within a CharacterProvider');
  });

  it('makeChoice with subclass-origin skill choice stores decision on parent class level row', () => {
    const character = buildSeedCharacter();
    const bardLevel1: BuildLevelRow = {
      sequence: 1,
      base_abilities: null,
      ability_method: null,
      class_id: 'bard',
      class_level: 1,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const bardLevel3: BuildLevelRow = {
      sequence: 3,
      base_abilities: null,
      ability_method: null,
      class_id: 'bard',
      class_level: 3,
      subclass_id: 'collegelore',
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, bardLevel1, bardLevel3]),
    });

    act(() => {
      result.current.makeChoice('skill-choice:subclass:collegelore:0' as ChoiceKey, {
        type: 'skill-choice',
        skills: ['history'],
      });
    });

    // Decision lands on the bard level-3 row — the level whose College of Lore feature grants it
    const bardRow = result.current.rows.find((r) => r.sequence === 3);
    expect(result.current.rows.find((r) => r.sequence === 1)?.choices?.['skill-choice:subclass:collegelore:0']).toBe(
      undefined
    );
    expect(bardRow?.choices?.['skill-choice:subclass:collegelore:0']).toEqual({
      type: 'skill-choice',
      skills: ['history'],
    });
  });

  it('makeChoice with subclass-origin choice fails gracefully when parent class has no active row', () => {
    const character = buildSeedCharacter();
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, fighterLevel1]),
    });

    const rowsBefore = result.current.rows;

    // feywanderer is a ranger subclass; no ranger row exists — should be a no-op
    act(() => {
      result.current.makeChoice('skill-choice:subclass:feywanderer:0' as ChoiceKey, {
        type: 'skill-choice',
        skills: ['deception'],
      });
    });

    expect(result.current.rows).toEqual(rowsBefore);
  });

  it('initialEquippedItems wiring: chain-mail + longsword produce AC 16 and a longsword attack', () => {
    const character = buildSeedCharacter({
      base_abilities: { str: 15, dex: 13, con: 14, int: 8, wis: 10, cha: 12 },
    } as Partial<Character>);

    const creationRowWithAbilities: BuildLevelRow = {
      sequence: 0,
      base_abilities: { str: 15, dex: 13, con: 14, int: 8, wis: 10, cha: 12 },
      ability_method: 'standard-array',
      class_id: null,
      class_level: null,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      // Resolved choices include bundle picks: chain-mail and longsword+shield
      choices: {
        'bundle-choice:class:fighter:0': { type: 'bundle-choice', bundleId: 'fighter-chainmail', slotPicks: {} },
        'bundle-choice:class:fighter:1': {
          type: 'bundle-choice',
          bundleId: 'martial-weapon-and-shield',
          slotPicks: { weapon: 'longsword', shield: 'shield' },
        },
        'bundle-choice:class:fighter:2': { type: 'bundle-choice', bundleId: 'light-crossbow-kit', slotPicks: {} },
        'bundle-choice:class:fighter:3': { type: 'bundle-choice', bundleId: 'dungeoneers-pack', slotPicks: {} },
        'skill-choice:class:fighter:0': { type: 'skill-choice', skills: ['athletics', 'perception'] },
        'fighting-style-choice:class:fighter:0': { type: 'fighting-style-choice', styles: ['dueling'] },
        'language-choice:species:human:0': { type: 'language-choice', languages: ['elvish'] },
        'tool-choice:background:soldier:0': { type: 'tool-choice', tools: ['gaming-set-dice'] },
        'language-choice:background:soldier:0': { type: 'language-choice', languages: ['dwarvish'] },
      },
      deleted_at: null,
    };

    const fighterRow: BuildLevelRow = {
      sequence: 1,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: 1,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    };

    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRowWithAbilities, fighterRow], ['chain-mail', 'longsword']),
    });

    const resolved = result.current.resolved;
    expect(resolved).not.toBeNull();
    // chain-mail + armored fighter: AC 16 (no DEX bonus, heavy armor)
    expect(resolved!.armorClass.effective).toBe(16);
    // longsword should appear in attacks
    expect(resolved!.attacks.length).toBeGreaterThan(0);
    expect(resolved!.attacks.some((a) => a.weaponId === 'longsword')).toBe(true);
  });
});

describe('level-down drops the decisions of the removed level (#305)', () => {
  it('a level-3 skill choice is pending again after level-down and level-up', () => {
    const character = buildSeedCharacter();
    const row = (sequence: number, classLevel: number): BuildLevelRow => ({
      sequence,
      base_abilities: null,
      ability_method: null,
      class_id: 'barbarian',
      class_level: classLevel,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: null,
      deleted_at: null,
    });
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, row(1, 1), row(2, 2), row(3, 3)]),
    });
    act(() => {
      result.current.makeChoice('skill-choice:class:barbarian:1' as ChoiceKey, {
        type: 'skill-choice',
        skills: ['survival'],
      });
    });
    expect(result.current.rows.find((r) => r.sequence === 3)?.choices?.['skill-choice:class:barbarian:1']).toEqual({
      type: 'skill-choice',
      skills: ['survival'],
    });
    act(() => result.current.levelDown());
    act(() => result.current.levelUp('barbarian', null));
    // The restored level-3 row starts with no choices, so the Primal Knowledge skill can be picked again.
    const restored = result.current.rows.find((r) => r.sequence === 3);
    expect(restored?.deleted_at).toBeNull();
    expect(restored?.choices?.['skill-choice:class:barbarian:1']).toBeUndefined();
    for (const r of result.current.rows) expect(r.choices?.['skill-choice:class:barbarian:1']).toBeUndefined();
  });
});

describe('level-down with choices saved by older builds on the first row (#305)', () => {
  it("moves the removed level's decisions onto the removed row, and undo brings them back", () => {
    const character = buildSeedCharacter();
    const row = (sequence: number, classLevel: number, choices: BuildLevelRow['choices'] = null): BuildLevelRow => ({
      sequence,
      base_abilities: null,
      ability_method: null,
      class_id: 'barbarian',
      class_level: classLevel,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices,
      deleted_at: null,
    });
    const legacyChoices = {
      'skill-choice:class:barbarian:0': { type: 'skill-choice', skills: ['athletics', 'perception'] },
      'skill-choice:class:barbarian:1': { type: 'skill-choice', skills: ['survival'] },
    } as BuildLevelRow['choices'];
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, row(1, 1, legacyChoices), row(2, 2), row(3, 3)]),
    });

    act(() => result.current.levelDown());
    const first = result.current.rows.find((r) => r.sequence === 1);
    const removed = result.current.rows.find((r) => r.sequence === 3);
    // Level-1 choice stays; the level-3 Primal Knowledge choice leaves with level 3.
    expect(first?.choices?.['skill-choice:class:barbarian:0']).toBeDefined();
    expect(first?.choices?.['skill-choice:class:barbarian:1']).toBeUndefined();
    expect(removed?.choices?.['skill-choice:class:barbarian:1']).toEqual({
      type: 'skill-choice',
      skills: ['survival'],
    });

    act(() => result.current.undoLevelDown());
    expect(
      result.current.rows.find((r) => r.sequence === 3)?.choices?.['skill-choice:class:barbarian:1']
    ).toBeDefined();
  });
});

describe('level-down keeps a choice whose grant moved to a lower level', () => {
  it("moves a Champion's Fighting Style saved on the level-10 row to the level-7 row", () => {
    const character = buildSeedCharacter();
    const row = (classLevel: number, choices: BuildLevelRow['choices'] = null): BuildLevelRow => ({
      sequence: classLevel,
      base_abilities: null,
      ability_method: null,
      class_id: 'fighter',
      class_level: classLevel,
      subclass_id: classLevel === 3 ? 'champion' : null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices,
      deleted_at: null,
    });
    const key = 'fighting-style-choice:class:fighter:1';
    const style = { type: 'fighting-style-choice', styles: ['defense'] } as const;
    // Saved before the grant moved from Fighter 10 to Fighter 7.
    const rows = Array.from({ length: 10 }, (_, i) =>
      row(i + 1, i === 9 ? ({ [key]: style } as BuildLevelRow['choices']) : null)
    );
    expect(findChoiceGrantLevel(key)).toEqual({ classId: 'fighter', classLevel: 7 });
    const { result } = renderHook(() => useCharacterContext(), {
      wrapper: createWrapper(character, [creationRow, ...rows]),
    });

    act(() => result.current.levelDown());
    expect(result.current.rows.find((r) => r.sequence === 7)?.choices?.[key]).toEqual(style);
    const removed = result.current.rows.find((r) => r.sequence === 10);
    expect(removed?.deleted_at).toBeTruthy();
    expect(removed?.choices?.[key]).toBeUndefined();
  });
});

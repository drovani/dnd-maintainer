/* eslint-disable i18next/no-literal-string */
import { LevelUpDialog } from '@/components/character-sheet/LevelUpDialog';
import type { ChoiceDecision, ChoiceKey } from '@/types/choices';
import type { LevelGrantPreview } from '@/lib/sources/level-grants';
import type { PendingChoice, ResolvedCharacter } from '@/types/resolved';
import { getSpellsForList } from '@/lib/sources/spells';
import type { SpellId } from '@/types/spells';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { defaultValue?: string; [k: string]: unknown }) => {
      const segments = key.split('.');
      return opts?.defaultValue ?? segments[segments.length - 1];
    },
  }),
}));

vi.mock('@/lib/sources/level-grants', () => ({
  getGrantsForLevel: vi.fn(),
}));

vi.mock('@/lib/use-all-choice-grants', () => ({
  collectChoiceGrantsFromGrants: vi.fn(),
}));

vi.mock('@/components/character-sheet/AsiOrFeatPicker', () => ({
  AsiOrFeatPicker: ({
    onDecide,
    asiChoice,
  }: {
    asiChoice: { choiceKey: ChoiceKey };
    featChoice: { choiceKey: ChoiceKey };
    onDecide: (key: ChoiceKey, d: ChoiceDecision) => void;
    onClear: (key: ChoiceKey) => void;
  }) => (
    <div data-testid="asi-or-feat-picker">
      <button onClick={() => onDecide(asiChoice.choiceKey, { type: 'asi', allocation: { str: 2 } })}>
        Allocate ASI
      </button>
    </div>
  ),
}));

vi.mock('@/components/character-builder/ChoicePicker', () => ({
  ChoicePicker: ({
    choice,
    onDecide,
    unavailableFeats,
  }: {
    choice: { choiceKey: ChoiceKey; type: string; count?: number };
    onDecide: (key: ChoiceKey, d: ChoiceDecision) => void;
    unavailableFeats?: ReadonlySet<string>;
  }) => (
    <div data-testid={`choice-picker-${choice.type}`} data-unavailable-feats={[...(unavailableFeats ?? [])].join(',')}>
      <button
        onClick={() => {
          if (choice.type === 'spell-choice') {
            onDecide(choice.choiceKey, {
              type: 'spell-choice',
              spellIds: ['fireball' as const],
            });
          } else if (choice.type === 'weapon-mastery-choice') {
            onDecide(choice.choiceKey, {
              type: 'weapon-mastery-choice',
              weaponIds: ['longsword'],
            });
          } else if (choice.type === 'saving-throw-choice') {
            onDecide(choice.choiceKey, {
              type: 'saving-throw-choice',
              savingThrows: ['str', 'con'],
            });
          }
        }}
      >
        Satisfy {choice.type}
      </button>
    </div>
  ),
}));

vi.mock('@/components/character-sheet/SubclassPicker', () => ({
  SubclassPicker: ({
    choice,
    onDecide,
  }: {
    choice: { choiceKey: ChoiceKey; classId: string };
    onDecide: (key: ChoiceKey, subclassId: string) => void;
  }) => (
    <div data-testid="subclass-picker">
      <button onClick={() => onDecide(choice.choiceKey, 'champion')}>Pick subclass</button>
    </div>
  ),
}));

vi.mock('@/components/character-sheet/FightingStylePicker', () => ({
  FightingStylePicker: ({
    choice,
    onDecide,
  }: {
    choice: { choiceKey: ChoiceKey };
    onDecide: (key: ChoiceKey, d: ChoiceDecision) => void;
  }) => (
    <div data-testid="fighting-style-picker">
      <button onClick={() => onDecide(choice.choiceKey, { type: 'fighting-style-choice', styles: ['archery'] })}>
        Satisfy fighting-style-choice
      </button>
    </div>
  ),
}));

import { getGrantsForLevel } from '@/lib/sources/level-grants';
import { collectChoiceGrantsFromGrants } from '@/lib/use-all-choice-grants';

const mockGetGrantsForLevel = vi.mocked(getGrantsForLevel);
const mockCollectChoiceGrants = vi.mocked(collectChoiceGrantsFromGrants);

const EMPTY_PREVIEW: LevelGrantPreview = { classGrants: [], subclassGrants: [] };
const MOCK_ABILITIES = {} as ResolvedCharacter['abilities'];

const BASE_PROPS = {
  open: true,
  onOpenChange: vi.fn(),
  onConfirm: vi.fn(),
  hitDie: 10,
  className: 'Fighter',
  targetLevel: 4,
  classId: 'fighter' as const,
  currentSubclassId: null,
  currentAbilities: MOCK_ABILITIES,
  alreadyChosenStyles: [] as const,
  resolvedWeaponProficiencies: [] as const,
  resolvedSkills: null,
  allDecisions: {} as Readonly<Record<ChoiceKey, ChoiceDecision>>,
};

describe('LevelUpDialog', () => {
  beforeEach(() => {
    mockGetGrantsForLevel.mockReturnValue(EMPTY_PREVIEW);
    mockCollectChoiceGrants.mockReturnValue([]);
  });

  it('renders with no choices and Confirm enabled when HP defaults to average', () => {
    render(<LevelUpDialog {...BASE_PROPS} />);
    const confirmBtn = screen.getByText('confirmLevelUp');
    // HP defaults to average, no choices to make — confirm should be enabled
    expect(confirmBtn).not.toBeDisabled();
  });

  it('defaults HP to the average again when reopened after a confirmed level-up', () => {
    const { rerender } = render(<LevelUpDialog {...BASE_PROPS} />);
    fireEvent.click(screen.getByText('confirmLevelUp'));
    rerender(<LevelUpDialog {...BASE_PROPS} open={false} />);
    rerender(<LevelUpDialog {...BASE_PROPS} targetLevel={5} />);
    expect(screen.getByText('confirmLevelUp')).not.toBeDisabled();
  });

  it('Confirm is DISABLED when a weapon-mastery choice is unsatisfied', () => {
    const weaponMasteryChoice: PendingChoice = {
      type: 'weapon-mastery-choice',
      choiceKey: 'weapon-mastery-choice:class:fighter:0' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 4 },
      count: 1,
      from: ['longsword', 'shortsword'],
      alreadyChosen: [],
    };
    mockCollectChoiceGrants.mockReturnValue([weaponMasteryChoice]);
    render(<LevelUpDialog {...BASE_PROPS} />);
    const confirmBtn = screen.getByText('confirmLevelUp');
    expect(confirmBtn).toBeDisabled();
  });

  it('Confirm is ENABLED once weapon-mastery choice is satisfied and HP is chosen', () => {
    const weaponMasteryChoice: PendingChoice = {
      type: 'weapon-mastery-choice',
      choiceKey: 'weapon-mastery-choice:class:fighter:0' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 4 },
      count: 1,
      from: ['longsword', 'shortsword'],
      alreadyChosen: [],
    };
    mockCollectChoiceGrants.mockReturnValue([weaponMasteryChoice]);
    render(<LevelUpDialog {...BASE_PROPS} />);

    fireEvent.click(screen.getByText('Satisfy weapon-mastery-choice'));
    const confirmBtn = screen.getByText('confirmLevelUp');
    expect(confirmBtn).not.toBeDisabled();
  });

  it('Confirm is DISABLED at ASI level until either ASI allocation or feat is chosen', () => {
    const asiChoice: PendingChoice = {
      type: 'asi',
      choiceKey: 'asi:class:fighter:3' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 4 },
      points: 2,
      from: null,
    };
    const featChoice: PendingChoice = {
      type: 'feat-choice',
      choiceKey: 'feat-choice:class:fighter:3' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 4 },
      from: null,
      category: 'general' as const,
    };
    mockCollectChoiceGrants.mockReturnValue([asiChoice, featChoice]);
    render(<LevelUpDialog {...BASE_PROPS} />);
    const confirmBtn = screen.getByText('confirmLevelUp');
    expect(confirmBtn).toBeDisabled();
  });

  it('Confirm is ENABLED once ASI is allocated at ASI level', () => {
    const asiChoice: PendingChoice = {
      type: 'asi',
      choiceKey: 'asi:class:fighter:3' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 4 },
      points: 2,
      from: null,
    };
    const featChoice: PendingChoice = {
      type: 'feat-choice',
      choiceKey: 'feat-choice:class:fighter:3' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 4 },
      from: null,
      category: 'general' as const,
    };
    mockCollectChoiceGrants.mockReturnValue([asiChoice, featChoice]);
    render(<LevelUpDialog {...BASE_PROPS} />);

    fireEvent.click(screen.getByText('Allocate ASI'));
    const confirmBtn = screen.getByText('confirmLevelUp');
    // Mock allocates str:2, points=2, so sum===points — gate should pass
    expect(confirmBtn).not.toBeDisabled();
  });

  it('passes the non-repeatable feats the character has to a feat-choice with no companion ASI', () => {
    const featChoice: PendingChoice = {
      type: 'feat-choice',
      choiceKey: 'feat-choice:class:fighter:3' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 4 },
      from: null,
      category: 'general' as const,
    };
    mockCollectChoiceGrants.mockReturnValue([featChoice]);
    render(<LevelUpDialog {...BASE_PROPS} existingFeats={new Set(['durable', 'elemental-adept'] as const)} />);
    // Durable can't be taken twice; Elemental Adept is repeatable
    expect(screen.getByTestId('choice-picker-feat-choice').dataset.unavailableFeats).toBe('durable');
  });

  it('renders a spell picker when a spell-choice is present at this level', () => {
    const spellChoice: PendingChoice = {
      type: 'spell-choice',
      choiceKey: 'spell-choice:class:wizard:0' as ChoiceKey,
      source: { origin: 'class', id: 'wizard' as const, level: 2 },
      count: 2,
      spellList: 'wizard' as const,
      spellLevel: 1,
    };
    mockCollectChoiceGrants.mockReturnValue([spellChoice]);
    render(<LevelUpDialog {...BASE_PROPS} />);
    expect(screen.getByTestId('choice-picker-spell-choice')).toBeInTheDocument();
  });

  it('blocks expertise in a skill that already has expertise from an earlier level', () => {
    const expertiseChoice: PendingChoice = {
      type: 'expertise-choice',
      choiceKey: 'expertise-choice:class:bard:1' as ChoiceKey,
      source: { origin: 'class', id: 'bard' as const, level: 9 },
      count: 2,
      from: ['acrobatics', 'arcana', 'athletics'],
      fromTools: [],
    };
    mockCollectChoiceGrants.mockReturnValue([expertiseChoice]);
    render(
      <LevelUpDialog
        {...BASE_PROPS}
        classId="bard"
        targetLevel={9}
        resolvedSkills={
          Object.fromEntries(
            (['acrobatics', 'arcana', 'athletics'] as const).map((id) => [id, { proficient: true, expertise: false }])
          ) as unknown as ResolvedCharacter['skills']
        }
        allDecisions={
          {
            ['expertise-choice:class:bard:0']: { type: 'expertise-choice', skills: ['acrobatics'], tools: [] },
          } as Readonly<Record<ChoiceKey, ChoiceDecision>>
        }
      />
    );
    const box = (skillId: string) =>
      Array.from(document.querySelectorAll('[role="checkbox"]')).find((b) =>
        (b.getAttribute('aria-labelledby') ?? b.id).includes(`skill-${skillId}`)
      );
    expect(box('acrobatics')).toHaveAttribute('aria-disabled', 'true');
    expect(box('arcana')).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('Confirm is DISABLED when a spell-choice with catalogued spells is unsatisfied', () => {
    const spellChoice: PendingChoice = {
      type: 'spell-choice',
      choiceKey: 'spell-choice:class:bard:1' as ChoiceKey,
      source: { origin: 'class', id: 'bard' as const, level: 2 },
      count: 1,
      spellList: 'bard' as const,
      spellLevel: 1,
    };
    mockCollectChoiceGrants.mockReturnValue([spellChoice]);
    render(<LevelUpDialog {...BASE_PROPS} />);
    expect(screen.getByText('confirmLevelUp')).toBeDisabled();
  });

  it('Confirm is ENABLED when a spell-choice targets a level with no catalogued spells (Bard L11)', () => {
    const spellChoice: PendingChoice = {
      type: 'spell-choice',
      choiceKey: 'spell-choice:class:bard:13' as ChoiceKey,
      source: { origin: 'class', id: 'bard' as const, level: 11 },
      count: 1,
      spellList: 'bard' as const,
      spellLevel: 6,
    };
    mockCollectChoiceGrants.mockReturnValue([spellChoice]);
    render(<LevelUpDialog {...BASE_PROPS} targetLevel={11} />);
    expect(screen.getByText('confirmLevelUp')).not.toBeDisabled();
  });

  it('Confirm is ENABLED when every spell in the pool is already known from other picks', () => {
    const cantripChoice: PendingChoice = {
      type: 'spell-choice',
      choiceKey: 'spell-choice:class:bard:2' as ChoiceKey,
      source: { origin: 'class', id: 'bard' as const, level: 10 },
      count: 1,
      spellList: 'bard' as const,
      spellLevel: 0,
    };
    mockCollectChoiceGrants.mockReturnValue([cantripChoice]);
    const allBardCantrips = getSpellsForList('bard', 0).map((sp) => sp.id) as SpellId[];
    render(
      <LevelUpDialog
        {...BASE_PROPS}
        classId="bard"
        targetLevel={10}
        allDecisions={
          {
            ['spell-choice:class:bard:0']: { type: 'spell-choice', spellIds: allBardCantrips },
          } as Readonly<Record<ChoiceKey, ChoiceDecision>>
        }
      />
    );
    expect(screen.getByText('confirmLevelUp')).not.toBeDisabled();
  });

  it('Confirm is DISABLED when a subclass choice is unsatisfied (level-3 subclass selection)', () => {
    const subclassChoice: PendingChoice = {
      type: 'subclass',
      choiceKey: 'subclass:class:fighter:0' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 3 },
      classId: 'fighter' as const,
    };
    mockCollectChoiceGrants.mockReturnValue([subclassChoice]);
    render(<LevelUpDialog {...BASE_PROPS} targetLevel={3} />);
    const confirmBtn = screen.getByText('confirmLevelUp');
    expect(confirmBtn).toBeDisabled();
  });

  it('Confirm is ENABLED once a subclass choice is made', () => {
    const subclassChoice: PendingChoice = {
      type: 'subclass',
      choiceKey: 'subclass:class:fighter:0' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 3 },
      classId: 'fighter' as const,
    };
    mockCollectChoiceGrants.mockReturnValue([subclassChoice]);
    render(<LevelUpDialog {...BASE_PROPS} targetLevel={3} />);
    fireEvent.click(screen.getByText('Pick subclass'));
    const confirmBtn = screen.getByText('confirmLevelUp');
    expect(confirmBtn).not.toBeDisabled();
  });

  it('Confirm is DISABLED when a fighting-style-choice is unsatisfied', () => {
    const styleChoice: PendingChoice = {
      type: 'fighting-style-choice',
      choiceKey: 'fighting-style-choice:class:fighter:0' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 1 },
      count: 1,
      from: ['archery', 'defense'],
      alreadyChosen: [],
    };
    mockCollectChoiceGrants.mockReturnValue([styleChoice]);
    render(<LevelUpDialog {...BASE_PROPS} />);
    const confirmBtn = screen.getByText('confirmLevelUp');
    expect(confirmBtn).toBeDisabled();
  });

  it('Confirm is ENABLED once a fighting-style-choice is made', () => {
    const styleChoice: PendingChoice = {
      type: 'fighting-style-choice',
      choiceKey: 'fighting-style-choice:class:fighter:0' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 1 },
      count: 1,
      from: ['archery', 'defense'],
      alreadyChosen: [],
    };
    mockCollectChoiceGrants.mockReturnValue([styleChoice]);
    render(<LevelUpDialog {...BASE_PROPS} />);
    fireEvent.click(screen.getByText('Satisfy fighting-style-choice'));
    const confirmBtn = screen.getByText('confirmLevelUp');
    expect(confirmBtn).not.toBeDisabled();
  });

  it('Confirm is DISABLED when a saving-throw-choice is unsatisfied', () => {
    const savingThrowChoice: PendingChoice = {
      type: 'saving-throw-choice',
      choiceKey: 'saving-throw-choice:class:fighter:0' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 1 },
      category: 'saving-throw',
      count: 2,
      from: ['str', 'con'],
    };
    mockCollectChoiceGrants.mockReturnValue([savingThrowChoice]);
    render(<LevelUpDialog {...BASE_PROPS} />);
    const confirmBtn = screen.getByText('confirmLevelUp');
    expect(confirmBtn).toBeDisabled();
  });

  it('Confirm is ENABLED once a saving-throw-choice is satisfied', () => {
    const savingThrowChoice: PendingChoice = {
      type: 'saving-throw-choice',
      choiceKey: 'saving-throw-choice:class:fighter:0' as ChoiceKey,
      source: { origin: 'class', id: 'fighter' as const, level: 1 },
      category: 'saving-throw',
      count: 2,
      from: ['str', 'con'],
    };
    mockCollectChoiceGrants.mockReturnValue([savingThrowChoice]);
    render(<LevelUpDialog {...BASE_PROPS} />);
    fireEvent.click(screen.getByText('Satisfy saving-throw-choice'));
    const confirmBtn = screen.getByText('confirmLevelUp');
    expect(confirmBtn).not.toBeDisabled();
  });
});

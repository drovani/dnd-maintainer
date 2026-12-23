import { OtherChoicesSection } from '@/components/character-builder/OtherChoicesSection';
import { useCharacterContext } from '@/hooks/useCharacterContext';
import { useAllChoiceGrants } from '@/lib/use-all-choice-grants';
import type { ChoiceKey } from '@/types/choices';
import type { PendingChoice } from '@/types/resolved';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@/hooks/useCharacterContext', () => ({ useCharacterContext: vi.fn() }));
vi.mock('@/lib/use-all-choice-grants', () => ({ useAllChoiceGrants: vi.fn() }));
vi.mock('@/components/character-sheet/PendingChoicesPanel', () => ({
  PendingChoiceRow: ({ choice }: { choice: PendingChoice }) => <div data-testid={`row-${choice.choiceKey}`} />,
  isUnfillableChoice: (choice: PendingChoice) => choice.choiceKey === UNFILLABLE_KEY,
  UnfillableChoicesNote: ({ choices }: { choices: readonly PendingChoice[] }) => (
    <div data-testid="unfillable-note">{choices.length}</div>
  ),
}));

const UNFILLABLE_KEY = 'spell-choice:subclass:collegelore:9';

const mockContext = vi.mocked(useCharacterContext);
const mockGrants = vi.mocked(useAllChoiceGrants);

// Claimed by the Skills step: never shown here.
const SKILLS: PendingChoice = {
  type: 'skill-choice',
  choiceKey: 'skill-choice:class:fighter:0' as ChoiceKey,
  source: { origin: 'class', id: 'fighter', level: 1 },
  count: 2,
  from: null,
} as PendingChoice;

// A level-4 class ASI: no builder step renders it.
const CLASS_ASI: PendingChoice = {
  type: 'asi',
  choiceKey: 'asi:class:fighter:0' as ChoiceKey,
  source: { origin: 'class', id: 'fighter', level: 4 },
  points: 2,
  from: null,
} as unknown as PendingChoice;

// A feat's saving-throw pick: no builder step renders it.
const RESILIENT_SAVE: PendingChoice = {
  type: 'saving-throw-choice',
  choiceKey: 'saving-throw-choice:feat:resilient:0' as ChoiceKey,
  source: { origin: 'subclass', id: 'collegelore', classId: 'bard', level: 6 },
  category: 'saving-throw',
  count: 1,
  from: null,
} as unknown as PendingChoice;

function setPending(pending: readonly PendingChoice[], choices: Record<string, unknown> = {}) {
  mockContext.mockReturnValue({
    resolved: { pendingChoices: pending },
    build: { choices },
    bundles: [],
    makeChoice: vi.fn(),
    clearChoice: vi.fn(),
  } as unknown as ReturnType<typeof useCharacterContext>);
}

describe('OtherChoicesSection', () => {
  beforeEach(() => {
    mockGrants.mockReturnValue([SKILLS, CLASS_ASI]);
  });

  it('renders nothing when every pending choice belongs to a step', () => {
    setPending([SKILLS]);
    const { container } = render(<OtherChoicesSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows pending choices no step claims, and not the claimed ones', () => {
    setPending([SKILLS, CLASS_ASI]);
    render(<OtherChoicesSection />);
    expect(screen.getByTestId(`row-${CLASS_ASI.choiceKey}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`row-${SKILLS.choiceKey}`)).not.toBeInTheDocument();
  });

  it('keeps a picker after its choice is made so it can still be changed', () => {
    setPending([CLASS_ASI]);
    const { rerender } = render(<OtherChoicesSection />);
    setPending([]);
    rerender(<OtherChoicesSection />);
    expect(screen.getByTestId(`row-${CLASS_ASI.choiceKey}`)).toBeInTheDocument();
  });

  it('shows a pending choice even when the grant list does not include it', () => {
    setPending([RESILIENT_SAVE]);
    render(<OtherChoicesSection />);
    expect(screen.getByTestId(`row-${RESILIENT_SAVE.choiceKey}`)).toBeInTheDocument();
  });

  it('shows a choice already decided on a resumed draft so it can still be changed', () => {
    setPending([], { [CLASS_ASI.choiceKey]: { type: 'asi', allocation: { str: 2 } } });
    render(<OtherChoicesSection />);
    expect(screen.getByTestId(`row-${CLASS_ASI.choiceKey}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`row-${SKILLS.choiceKey}`)).not.toBeInTheDocument();
  });

  it('lists an unfillable choice in a note instead of an empty picker', () => {
    const unfillable = {
      ...RESILIENT_SAVE,
      type: 'spell-choice',
      choiceKey: UNFILLABLE_KEY,
    } as unknown as PendingChoice;
    setPending([unfillable]);
    render(<OtherChoicesSection />);
    expect(screen.getByTestId('unfillable-note')).toHaveTextContent('1');
    expect(screen.queryByTestId(`row-${UNFILLABLE_KEY}`)).not.toBeInTheDocument();
  });
});

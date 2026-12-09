import { PendingChoicesPanel } from '@/components/character-sheet/PendingChoicesPanel';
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
vi.mock('@/components/character-builder/ChoicePicker', () => ({
  ChoicePicker: ({ choice }: { choice: PendingChoice }) => <div data-testid={`picker-${choice.choiceKey}`} />,
}));

const mockContext = vi.mocked(useCharacterContext);
const mockGrants = vi.mocked(useAllChoiceGrants);

const LANGUAGES: PendingChoice = {
  type: 'language-choice',
  choiceKey: 'language-choice:species:human:0' as ChoiceKey,
  source: { origin: 'species', id: 'human' },
  count: 2,
  from: null,
} as PendingChoice;

const SKILLS: PendingChoice = {
  type: 'skill-choice',
  choiceKey: 'skill-choice:class:bard:0' as ChoiceKey,
  source: { origin: 'class', id: 'bard', level: 1 },
  count: 3,
  from: null,
} as PendingChoice;

const BARD_L6_SPELL: PendingChoice = {
  type: 'spell-choice',
  choiceKey: 'spell-choice:class:bard:13' as ChoiceKey,
  source: { origin: 'class', id: 'bard', level: 11 },
  count: 1,
  spellList: 'bard',
  spellLevel: 6,
};

function setPending(pending: readonly PendingChoice[]) {
  mockContext.mockReturnValue({
    resolved: { pendingChoices: pending },
    build: { choices: {} },
    bundles: [],
    makeChoice: vi.fn(),
    clearChoice: vi.fn(),
  } as unknown as ReturnType<typeof useCharacterContext>);
}

describe('PendingChoicesPanel', () => {
  beforeEach(() => {
    mockGrants.mockReturnValue([LANGUAGES, SKILLS, BARD_L6_SPELL]);
  });

  it('renders nothing when no choices are pending', () => {
    setPending([]);
    const { container } = render(<PendingChoicesPanel />);
    expect(container).toBeEmptyDOMElement();
  });

  it('lists only pending choices, not ones completed earlier', () => {
    setPending([SKILLS]);
    render(<PendingChoicesPanel />);
    expect(screen.getByTestId(`picker-${SKILLS.choiceKey}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`picker-${LANGUAGES.choiceKey}`)).not.toBeInTheDocument();
  });

  it('keeps a picker mounted after its choice is satisfied while others remain', () => {
    setPending([SKILLS, LANGUAGES]);
    const { rerender } = render(<PendingChoicesPanel />);
    setPending([SKILLS]);
    rerender(<PendingChoicesPanel />);
    expect(screen.getByTestId(`picker-${LANGUAGES.choiceKey}`)).toBeInTheDocument();
  });

  it('shows a quiet note instead of the call to action when only unfillable choices remain', () => {
    setPending([BARD_L6_SPELL]);
    render(<PendingChoicesPanel />);
    expect(screen.getByTestId('unfillable-choices')).toBeInTheDocument();
    expect(screen.queryByText('characterBuilder.pendingChoices.title')).not.toBeInTheDocument();
    expect(screen.queryByTestId(`picker-${BARD_L6_SPELL.choiceKey}`)).not.toBeInTheDocument();
  });

  it('shows actionable pickers plus the unfillable note when both exist', () => {
    setPending([SKILLS, BARD_L6_SPELL]);
    render(<PendingChoicesPanel />);
    expect(screen.getByText('characterBuilder.pendingChoices.title')).toBeInTheDocument();
    expect(screen.getByTestId(`picker-${SKILLS.choiceKey}`)).toBeInTheDocument();
    expect(screen.getByTestId('unfillable-choices')).toBeInTheDocument();
  });
});

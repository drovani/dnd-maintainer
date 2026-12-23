import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConditionsPanel } from '@/components/character-sheet/ConditionsPanel';
import { CONDITION_IDS } from '@/lib/sources/conditions';
import type { Character } from '@/types/database';

vi.mock('react-i18next', () => ({
  useTranslation: (_ns?: string) => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      // Return last two segments for conditions (e.g. "blinded.name", "blinded.description")
      // and last segment for everything else (e.g. "conditions", "resourcePools").
      const segments = key.split('.');
      if (opts?.defaultValue !== undefined) return opts.defaultValue as string;
      if (segments.length >= 2) {
        return segments.slice(-2).join('.');
      }
      return segments[segments.length - 1];
    },
  }),
}));

function buildMinimalCharacter(overrides: Partial<Character> = {}): Character {
  return {
    id: 'char-1',
    slug: 'test-char',
    previous_slugs: [],
    created_at: '',
    updated_at: '',
    campaign_id: 'camp-1',
    name: 'Test Character',
    player_name: null,
    character_type: 'pc',
    species: null,
    class: null,
    subclass: null,
    level: 1,
    background: null,
    alignment: null,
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
    status: 'ready',
    weapon_masteries: null,
    heroic_inspiration: false,
    exhaustion_level: 0,
    conditions: [],
    hit_dice_used: null,
    spell_slots_used: null,
    rest_choices: {},
    ...overrides,
  };
}

/** The condition toggles (they carry aria-pressed), not the exhaustion stepper buttons. */
function conditionButtons(): HTMLElement[] {
  return screen.getAllByRole('button').filter((b) => b.hasAttribute('aria-pressed'));
}

describe('ConditionsPanel', () => {
  it('renders the section heading', () => {
    render(<ConditionsPanel character={buildMinimalCharacter()} onUpdate={vi.fn()} />);
    // tc('characterSheet.sections.conditions') → last segment = "conditions"
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('conditions');
  });

  it('renders a button per catalog condition except the separately-modeled exhaustion', () => {
    render(<ConditionsPanel character={buildMinimalCharacter()} onUpdate={vi.fn()} />);
    const buttons = conditionButtons();
    // Exhaustion is excluded (it has its own graded exhaustion_level control).
    expect(buttons).toHaveLength(CONDITION_IDS.filter((id) => id !== 'exhaustion').length);
    expect(screen.queryByText('exhaustion.name')).not.toBeInTheDocument();
  });

  it('all conditions have aria-pressed=false when conditions is empty', () => {
    render(<ConditionsPanel character={buildMinimalCharacter({ conditions: [] })} onUpdate={vi.fn()} />);
    const buttons = conditionButtons();
    for (const btn of buttons) {
      expect(btn).toHaveAttribute('aria-pressed', 'false');
    }
  });

  it('blinded condition has aria-pressed=true when conditions contains blinded', () => {
    render(<ConditionsPanel character={buildMinimalCharacter({ conditions: ['blinded'] })} onUpdate={vi.fn()} />);
    // t('conditions.blinded.name') → "blinded.name"
    const blindedButton = screen.getByRole('button', { name: /blinded\.name/i });
    expect(blindedButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('other conditions remain inactive when only blinded is active', () => {
    render(<ConditionsPanel character={buildMinimalCharacter({ conditions: ['blinded'] })} onUpdate={vi.fn()} />);
    const charmedButton = screen.getByRole('button', { name: /charmed\.name/i });
    expect(charmedButton).toHaveAttribute('aria-pressed', 'false');
  });

  it('clicking an inactive condition calls onUpdate with it added', async () => {
    const onUpdate = vi.fn();
    render(<ConditionsPanel character={buildMinimalCharacter({ conditions: [] })} onUpdate={onUpdate} />);
    const blindedButton = screen.getByRole('button', { name: /blinded\.name/i });
    await userEvent.click(blindedButton);
    expect(onUpdate).toHaveBeenCalledWith({ conditions: ['blinded'] });
  });

  it('clicking an active condition calls onUpdate with it removed', async () => {
    const onUpdate = vi.fn();
    render(
      <ConditionsPanel character={buildMinimalCharacter({ conditions: ['blinded', 'charmed'] })} onUpdate={onUpdate} />
    );
    const blindedButton = screen.getByRole('button', { name: /blinded\.name/i });
    await userEvent.click(blindedButton);
    expect(onUpdate).toHaveBeenCalledWith({ conditions: ['charmed'] });
  });

  it('title attribute on badge carries the description', () => {
    render(<ConditionsPanel character={buildMinimalCharacter()} onUpdate={vi.fn()} />);
    // t('conditions.blinded.description') → "blinded.description"
    expect(screen.getByTitle('blinded.description')).toBeInTheDocument();
  });

  it('does not call onUpdate on initial render', () => {
    const onUpdate = vi.fn();
    render(<ConditionsPanel character={buildMinimalCharacter()} onUpdate={onUpdate} />);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('treats character.conditions as empty array when undefined', () => {
    // conditions is typed as required but the guard `?? []` handles runtime undefined
    const character = buildMinimalCharacter({ conditions: undefined as unknown as [] });
    render(<ConditionsPanel character={character} onUpdate={vi.fn()} />);
    const buttons = conditionButtons();
    for (const btn of buttons) {
      expect(btn).toHaveAttribute('aria-pressed', 'false');
    }
  });
});

describe('ConditionsPanel — exhaustion and Heroic Inspiration (#223)', () => {
  it('shows level 0 with no penalty, and only the increase button enabled', () => {
    render(<ConditionsPanel character={buildMinimalCharacter({ exhaustion_level: 0 })} onUpdate={vi.fn()} />);
    expect(screen.getByTestId('exhaustion-level')).toHaveTextContent('0');
    expect(screen.getByRole('button', { name: 'status.decrement' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'status.increment' })).toBeEnabled();
    expect(screen.queryByText('status.exhaustionPenalty')).toBeNull();
  });

  it('increments and decrements exhaustion_level through onUpdate', async () => {
    const onUpdate = vi.fn();
    render(<ConditionsPanel character={buildMinimalCharacter({ exhaustion_level: 2 })} onUpdate={onUpdate} />);
    await userEvent.click(screen.getByRole('button', { name: 'status.increment' }));
    expect(onUpdate).toHaveBeenLastCalledWith({ exhaustion_level: 3 });
    // Builds on the local value (3), not the stale prop (2).
    await userEvent.click(screen.getByRole('button', { name: 'status.decrement' }));
    expect(onUpdate).toHaveBeenLastCalledWith({ exhaustion_level: 2 });
    expect(screen.getByText(/status\.exhaustionPenalty/)).toBeInTheDocument();
  });

  it('fast clicks build on each other before the saved value comes back', async () => {
    const onUpdate = vi.fn();
    render(<ConditionsPanel character={buildMinimalCharacter({ exhaustion_level: 2 })} onUpdate={onUpdate} />);
    const plus = screen.getByRole('button', { name: 'status.increment' });
    await userEvent.click(plus);
    await userEvent.click(plus);
    expect(onUpdate.mock.calls.map((c) => c[0])).toEqual([{ exhaustion_level: 3 }, { exhaustion_level: 4 }]);
    expect(screen.getByTestId('exhaustion-level')).toHaveTextContent('4');
  });

  it('follows the saved value when it changes (e.g. after a long rest)', () => {
    const { rerender } = render(
      <ConditionsPanel character={buildMinimalCharacter({ exhaustion_level: 3 })} onUpdate={vi.fn()} />
    );
    rerender(<ConditionsPanel character={buildMinimalCharacter({ exhaustion_level: 2 })} onUpdate={vi.fn()} />);
    expect(screen.getByTestId('exhaustion-level')).toHaveTextContent('2');
  });

  it('shows the d20 and speed penalties, and Dead at level 6', () => {
    const { rerender } = render(
      <ConditionsPanel character={buildMinimalCharacter({ exhaustion_level: 2 })} onUpdate={vi.fn()} />
    );
    expect(screen.getByText(/status\.exhaustionPenalty/)).toHaveTextContent('status.exhaustionSpeedPenalty');
    rerender(<ConditionsPanel character={buildMinimalCharacter({ exhaustion_level: 6 })} onUpdate={vi.fn()} />);
    expect(screen.getByText('status.dead')).toBeInTheDocument();
  });

  it('drops a legacy boolean exhaustion entry when another condition is toggled', async () => {
    const onUpdate = vi.fn();
    render(
      <ConditionsPanel
        character={buildMinimalCharacter({ conditions: ['exhaustion', 'prone'] as Character['conditions'] })}
        onUpdate={onUpdate}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'prone.name' }));
    expect(onUpdate).toHaveBeenLastCalledWith({ conditions: [] });
  });

  it('cannot go above 6', () => {
    render(<ConditionsPanel character={buildMinimalCharacter({ exhaustion_level: 6 })} onUpdate={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'status.increment' })).toBeDisabled();
  });

  it('toggles heroic_inspiration', async () => {
    const onUpdate = vi.fn();
    render(<ConditionsPanel character={buildMinimalCharacter({ heroic_inspiration: false })} onUpdate={onUpdate} />);
    await userEvent.click(screen.getByRole('switch', { name: 'status.heroicInspiration' }));
    expect(onUpdate).toHaveBeenLastCalledWith({ heroic_inspiration: true });
  });
});

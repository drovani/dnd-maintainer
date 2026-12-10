import { render, screen, fireEvent } from '@testing-library/react';
import { ResistancesPanel } from '@/components/character-sheet/ResistancesPanel';
import { FIENDISH_RESILIENCE_FEATURE_ID } from '@/lib/fiendish-resilience';
import type { Character } from '@/types/database';
import type { ResolvedCharacter } from '@/types/resolved';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

function makeResolved(overrides: Partial<ResolvedCharacter> = {}): ResolvedCharacter {
  return { features: [], resistances: [], ...overrides } as unknown as ResolvedCharacter;
}

const fiendFeature = {
  feature: { id: FIENDISH_RESILIENCE_FEATURE_ID },
  source: { origin: 'subclass', id: 'fiendpatron' },
} as unknown as ResolvedCharacter['features'][number];

function makeCharacter(restChoices: Character['rest_choices'] = {}): Character {
  return { rest_choices: restChoices } as Character;
}

describe('ResistancesPanel', () => {
  it('renders nothing without resistances or Fiendish Resilience', () => {
    const { container } = render(
      <ResistancesPanel resolved={makeResolved()} character={makeCharacter()} onUpdate={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('lists build resistances', () => {
    render(
      <ResistancesPanel
        resolved={makeResolved({ resistances: [{ value: 'fire', sources: [{ origin: 'species', id: 'tiefling' }] }] })}
        character={makeCharacter()}
        onUpdate={vi.fn()}
      />
    );
    expect(screen.getByText('damageTypes.fire')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers every type but Force for Fiendish Resilience and saves the pick to rest_choices', () => {
    const onUpdate = vi.fn();
    render(
      <ResistancesPanel
        resolved={makeResolved({ features: [fiendFeature] })}
        character={makeCharacter({ other: 'x' })}
        onUpdate={onUpdate}
      />
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(12);
    expect(screen.queryByText('damageTypes.force')).toBeNull();
    expect(screen.getByText('characterSheet.resistances.none')).toBeTruthy();

    fireEvent.click(screen.getByText('damageTypes.cold').closest('button')!);
    expect(onUpdate).toHaveBeenCalledWith({ rest_choices: { other: 'x', [FIENDISH_RESILIENCE_FEATURE_ID]: 'cold' } });
  });

  it('shows the chosen type as a resistance, keeps it on a re-click, and clears it with Clear', () => {
    const onUpdate = vi.fn();
    render(
      <ResistancesPanel
        resolved={makeResolved({ features: [fiendFeature] })}
        character={makeCharacter({ [FIENDISH_RESILIENCE_FEATURE_ID]: 'poison' })}
        onUpdate={onUpdate}
      />
    );
    // Once in the resistance list, once as the pressed picker button
    expect(screen.getAllByText('damageTypes.poison')).toHaveLength(2);
    const pressed = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(1);

    fireEvent.click(pressed[0]);
    expect(onUpdate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('characterSheet.resistances.clear'));
    expect(onUpdate).toHaveBeenCalledWith({ rest_choices: {} });
  });

  it('ignores a stored choice when the character no longer has the feature', () => {
    render(
      <ResistancesPanel
        resolved={makeResolved({ resistances: [{ value: 'fire', sources: [] }] })}
        character={makeCharacter({ [FIENDISH_RESILIENCE_FEATURE_ID]: 'poison' })}
        onUpdate={vi.fn()}
      />
    );
    expect(screen.queryByText('damageTypes.poison')).toBeNull();
  });
});

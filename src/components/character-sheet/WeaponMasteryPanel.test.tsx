import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WeaponMasteryPanel } from '@/components/character-sheet/WeaponMasteryPanel';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('WeaponMasteryPanel', () => {
  it('renders nothing when the character has no weapon masteries', () => {
    const { container } = render(<WeaponMasteryPanel masteries={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('lists each mastered weapon with its mastery property name and description', () => {
    render(
      <WeaponMasteryPanel
        masteries={[
          { weaponId: 'longsword', masteryId: 'sap' },
          { weaponId: 'greataxe', masteryId: 'cleave' },
        ]}
      />
    );
    expect(screen.getByText('characterSheet.sections.weaponMasteries')).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    // Weapon names come from the gamedata weapon keys, sorted by name.
    expect(items[0]).toHaveTextContent('items.weapons.greataxe.name');
    expect(items[1]).toHaveTextContent('items.weapons.longsword.name');
    expect(screen.getByText('weaponMasteries.sap.name')).toBeInTheDocument();
    expect(screen.getByText('weaponMasteries.cleave.description')).toBeInTheDocument();
  });
});

describe('every weapon with a mastery has a translated name', () => {
  it('gamedata has items.weapons.<id>.name for each WEAPON_CATALOG entry', async () => {
    const { WEAPON_CATALOG } = await import('@/lib/sources/items');
    const gamedata = (await import('@/locales/en/gamedata.json')).default as {
      items: { weapons: Record<string, { name?: string }> };
    };
    const missing = WEAPON_CATALOG.filter((w) => !gamedata.items.weapons[w.id]?.name).map((w) => w.id);
    expect(missing).toEqual([]);
  });
});

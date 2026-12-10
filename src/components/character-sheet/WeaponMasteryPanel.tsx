import { useTranslation } from 'react-i18next';
import { getItemNameKey } from '@/lib/sources/items';
import type { Character } from '@/types/database';
import type { ResolvedCharacter } from '@/types/resolved';

/**
 * The weapons the character has Weapon Mastery with, and each one's mastery property (#316).
 * Shown with equipment and spells, whether or not the weapon is equipped.
 */
export function WeaponMasteryPanel({
  masteries,
}: {
  readonly masteries: ResolvedCharacter['weaponMasteries'] | NonNullable<Character['weapon_masteries']>;
}) {
  const { t } = useTranslation('gamedata');
  const { t: tc } = useTranslation('common');

  if (masteries.length === 0) return null;

  const rows = masteries
    // Every catalog weapon has a gamedata name (see the test), so the fallback is never shown.
    .map((m) => ({ ...m, weaponName: t(getItemNameKey('weapon', m.weaponId), { defaultValue: m.weaponId }) }))
    .sort((a, b) => a.weaponName.localeCompare(b.weaponName));

  return (
    <div className="sheet-panel">
      <h2 className="text-lg font-bold text-foreground mb-4">{tc('characterSheet.sections.weaponMasteries')}</h2>
      <ul className="space-y-2 text-xs">
        {rows.map((m) => (
          <li key={m.weaponId} className="py-2 px-2 rounded bg-muted/50">
            <div className="flex justify-between gap-2">
              <span className="font-semibold text-foreground">{m.weaponName}</span>
              <span className="text-primary font-medium">{t(`weaponMasteries.${m.masteryId}.name`)}</span>
            </div>
            <p className="text-muted-foreground mt-1">{t(`weaponMasteries.${m.masteryId}.description`)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

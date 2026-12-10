import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  FIENDISH_RESILIENCE_FEATURE_ID,
  FIENDISH_RESILIENCE_TYPES,
  getFiendishResilienceType,
  withFiendishResilienceType,
} from '@/lib/fiendish-resilience';
import type { Character } from '@/types/database';
import type { DamageTypeId } from '@/types/grants';
import type { ResolvedCharacter } from '@/types/resolved';
import { useTranslation } from 'react-i18next';

interface ResistancesPanelProps {
  readonly resolved: ResolvedCharacter;
  readonly character: Character;
  readonly onUpdate: (updates: Partial<Character>) => void;
}

/**
 * Damage resistances from the build (species, subclass features…) plus the Fiend Warlock's
 * Fiendish Resilience, a damage type re-chosen after each Short or Long Rest and stored in
 * `characters.rest_choices`. Renders nothing for a character with neither.
 */
export function ResistancesPanel({ resolved, character, onUpdate }: ResistancesPanelProps) {
  const { t } = useTranslation('gamedata');
  const { t: tc } = useTranslation('common');

  const hasFiendishResilience = resolved.features.some((f) => f.feature.id === FIENDISH_RESILIENCE_FEATURE_ID);
  const fiendishType = hasFiendishResilience ? getFiendishResilienceType(character) : null;
  const buildTypes = resolved.resistances.map((r) => r.value);

  if (buildTypes.length === 0 && !hasFiendishResilience) return null;

  const allTypes: readonly DamageTypeId[] =
    fiendishType && !buildTypes.includes(fiendishType) ? [...buildTypes, fiendishType] : buildTypes;

  function handlePick(damageType: DamageTypeId | null): void {
    onUpdate({ rest_choices: withFiendishResilienceType(character.rest_choices, damageType) });
  }

  return (
    <div className="bg-card border rounded-lg p-6" data-testid="resistances-panel">
      <h2 className="text-lg font-bold text-foreground mb-4">{tc('characterSheet.sections.resistances')}</h2>
      {allTypes.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {allTypes.map((damageType) => (
            <Badge key={damageType} variant="secondary">
              {t(`damageTypes.${damageType}`)}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{tc('characterSheet.resistances.none')}</p>
      )}

      {hasFiendishResilience && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium text-foreground">{t(`features.${FIENDISH_RESILIENCE_FEATURE_ID}.name`)}</p>
          <p className="text-xs text-muted-foreground">{tc('characterSheet.resistances.fiendishResilienceHint')}</p>
          <div className="flex flex-wrap gap-1">
            {FIENDISH_RESILIENCE_TYPES.map((damageType) => {
              const isActive = fiendishType === damageType;
              return (
                <button
                  key={damageType}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    if (!isActive) handlePick(damageType);
                  }}
                  className="cursor-pointer"
                >
                  <Badge variant={isActive ? 'default' : 'outline'} className="pointer-events-none">
                    {t(`damageTypes.${damageType}`)}
                  </Badge>
                </button>
              );
            })}
            {fiendishType && (
              <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => handlePick(null)}>
                {tc('characterSheet.resistances.clear')}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

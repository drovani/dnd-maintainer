import { Minus, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { CONDITION_IDS, type ConditionId } from '@/lib/sources/conditions';
import type { Character } from '@/types/database';
import { exhaustionPenalty, type ExhaustionLevel } from '@/lib/dnd-helpers';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface ConditionsPanelProps {
  readonly character: Character;
  readonly onUpdate: (updates: Partial<Character>) => void;
}

// Exhaustion is modeled separately as a graded `exhaustion_level` (0-6) with its own control,
// so it is excluded here to avoid a second, boolean source of truth for the same condition.
const PANEL_CONDITION_IDS = CONDITION_IDS.filter((id) => id !== 'exhaustion');

const MAX_EXHAUSTION: ExhaustionLevel = 6;

export function ConditionsPanel({ character, onUpdate }: ConditionsPanelProps) {
  const { t } = useTranslation('gamedata');
  const { t: tc } = useTranslation('common');

  const activeConditions = character.conditions ?? [];

  const savedExhaustion = character.exhaustion_level ?? 0;
  // Local copy so fast clicks build on each other instead of on the not-yet-saved prop.
  const [exhaustion, setExhaustionState] = useState<ExhaustionLevel>(savedExhaustion);
  // When the saved value changes (save finished, long rest, another tab), adopt it.
  const [lastSaved, setLastSaved] = useState<ExhaustionLevel>(savedExhaustion);
  if (lastSaved !== savedExhaustion) {
    setLastSaved(savedExhaustion);
    setExhaustionState(savedExhaustion);
  }
  const penalty = exhaustionPenalty(exhaustion);
  const exhaustionLabelId = useId();
  const inspirationId = useId();

  function setExhaustion(level: number): void {
    const clamped = Math.min(MAX_EXHAUSTION, Math.max(0, level)) as ExhaustionLevel;
    if (clamped === exhaustion) return;
    setExhaustionState(clamped);
    onUpdate({ exhaustion_level: clamped });
  }

  function handleToggle(id: ConditionId): void {
    const isActive = activeConditions.includes(id);
    // Drop any legacy boolean 'exhaustion' entry: exhaustion lives in exhaustion_level now.
    const current = activeConditions.filter((c) => c !== 'exhaustion');
    const next: ConditionId[] = isActive ? current.filter((c) => c !== id) : [...current, id];
    onUpdate({ conditions: next });
  }

  return (
    <div className="bg-card border rounded-lg p-6">
      <h2 className="text-lg font-bold text-foreground mb-4">{tc('characterSheet.sections.conditions')}</h2>
      <div className="flex flex-wrap gap-1">
        {PANEL_CONDITION_IDS.map((id) => {
          const isActive = activeConditions.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleToggle(id)}
              className="cursor-pointer"
            >
              <Badge
                variant={isActive ? 'default' : 'outline'}
                title={t(`conditions.${id}.description`)}
                className="pointer-events-none"
              >
                {t(`conditions.${id}.name`)}
              </Badge>
            </button>
          );
        })}
      </div>

      <div className="mt-4 space-y-3 border-t pt-4">
        <div className="flex items-center gap-2">
          <span id={exhaustionLabelId} className="text-sm font-medium text-foreground flex-1">
            {tc('characterSheet.status.exhaustionLevel')}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="p-1"
            onClick={() => setExhaustion(exhaustion - 1)}
            disabled={exhaustion <= 0}
            aria-label={tc('characterSheet.status.decrement')}
          >
            <Minus className="size-4" />
          </Button>
          <output
            className="w-6 text-center font-bold tabular-nums"
            aria-labelledby={exhaustionLabelId}
            aria-live="polite"
            data-testid="exhaustion-level"
          >
            {exhaustion}
          </output>
          <Button
            variant="outline"
            size="sm"
            className="p-1"
            onClick={() => setExhaustion(exhaustion + 1)}
            disabled={exhaustion >= MAX_EXHAUSTION}
            aria-label={tc('characterSheet.status.increment')}
          >
            <Plus className="size-4" />
          </Button>
        </div>
        {exhaustion > 0 && (
          <p className="text-xs text-destructive" title={t('conditions.exhaustion.description')}>
            {penalty.dead
              ? tc('characterSheet.status.dead')
              : `${tc('characterSheet.status.exhaustionPenalty', { penalty: penalty.d20Penalty })} · ${tc(
                  'characterSheet.status.exhaustionSpeedPenalty',
                  { penalty: penalty.speedPenalty }
                )}`}
          </p>
        )}
        <div className="flex items-center gap-2">
          <Label htmlFor={inspirationId} className="text-sm font-medium text-foreground flex-1">
            {tc('characterSheet.status.heroicInspiration')}
          </Label>
          <Switch
            id={inspirationId}
            checked={character.heroic_inspiration ?? false}
            onCheckedChange={(checked) => onUpdate({ heroic_inspiration: checked })}
          />
        </div>
      </div>
    </div>
  );
}

import { AsiAllocator } from '@/components/character-sheet/AsiAllocator';
import { ChoicePicker } from '@/components/character-builder/ChoicePicker';
import { Button } from '@/components/ui/button';
import type { AbilityKey, FeatId } from '@/lib/dnd-helpers';
import type { UnmetFeatPrerequisites } from '@/lib/sources/feat-prerequisites';
import type { ChoiceDecision, ChoiceKey } from '@/types/choices';
import type { PendingChoice, ResolvedCharacter } from '@/types/resolved';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface AsiOrFeatPickerProps {
  readonly asiChoice: Extract<PendingChoice, { type: 'asi' }>;
  readonly featChoice: Extract<PendingChoice, { type: 'feat-choice' }>;
  readonly abilities: ResolvedCharacter['abilities'];
  readonly asiDecision?: ChoiceDecision | undefined;
  readonly featDecision?: ChoiceDecision | undefined;
  readonly onDecide: (key: ChoiceKey, decision: ChoiceDecision) => void;
  readonly onClear: (key: ChoiceKey) => void;
  /** Feats that can't be picked again (already on the character and not repeatable). */
  readonly unavailableFeats?: ReadonlySet<FeatId>;
  /** Feats the character doesn't qualify for, with the missing requirements. */
  readonly unmetPrerequisites?: UnmetFeatPrerequisites;
}

export function AsiOrFeatPicker({
  asiChoice,
  featChoice,
  abilities,
  asiDecision,
  featDecision,
  onDecide,
  onClear,
  unavailableFeats,
  unmetPrerequisites,
}: AsiOrFeatPickerProps) {
  const { t } = useTranslation('common');

  // The active tab is local state, seeded from any existing decision. It can't be derived
  // from the decisions alone: switching to Feat clears the ASI before a feat is picked, so a
  // derived mode would snap back to ASI and leave the allocator showing points that were
  // already cleared from the decision map.
  const [activeMode, setActiveMode] = useState<'asi' | 'feat'>(featDecision?.type === 'feat-choice' ? 'feat' : 'asi');

  const handleModeChange = (newMode: 'asi' | 'feat') => {
    if (newMode === activeMode) return;
    // Either-or: drop the other option's decision when switching
    onClear(newMode === 'asi' ? featChoice.choiceKey : asiChoice.choiceKey);
    setActiveMode(newMode);
  };

  const handleAsiDecide = (key: ChoiceKey, allocation: Partial<Record<AbilityKey, number>>) => {
    onDecide(key, { type: 'asi', allocation });
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t('characterSheet.levelUp.asiOrFeatPrompt')}</p>
      <div
        className="flex gap-1 rounded-lg border p-1"
        role="group"
        aria-label={t('characterSheet.levelUp.asiOrFeatPrompt')}
      >
        <Button
          variant={activeMode === 'asi' ? 'default' : 'ghost'}
          size="sm"
          className="flex-1"
          onClick={() => handleModeChange('asi')}
          aria-pressed={activeMode === 'asi'}
        >
          {t('characterSheet.levelUp.chooseAsi')}
        </Button>
        <Button
          variant={activeMode === 'feat' ? 'default' : 'ghost'}
          size="sm"
          className="flex-1"
          onClick={() => handleModeChange('feat')}
          aria-pressed={activeMode === 'feat'}
        >
          {t('characterSheet.levelUp.chooseFeat')}
        </Button>
      </div>

      {activeMode === 'asi' ? (
        <AsiAllocator
          choice={asiChoice}
          abilities={abilities}
          currentDecision={asiDecision}
          onDecide={handleAsiDecide}
          onClear={onClear}
          autoCommit
        />
      ) : (
        <ChoicePicker
          choice={featChoice}
          currentDecision={featDecision}
          onDecide={onDecide}
          onClear={onClear}
          unavailableFeats={unavailableFeats}
          unmetPrerequisites={unmetPrerequisites}
        />
      )}
    </div>
  );
}

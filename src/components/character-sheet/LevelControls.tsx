import { useMemo, useState } from 'react';
import { liveDecisions } from '@/lib/sources/live-decisions';
import { featPrerequisiteContext, getUnmetFeatPrerequisites } from '@/lib/sources/feat-prerequisites';
import { featureIdsOutsideChoice } from '@/lib/sources/choice-availability';
import { Button } from '@/components/ui/button';
import { LevelUpDialog } from '@/components/character-sheet/LevelUpDialog';
import { useCharacterContext } from '@/hooks/useCharacterContext';
import { DND_CLASSES } from '@/lib/dnd-helpers';
import type { ClassId, FeatId, FightingStyleId } from '@/lib/dnd-helpers';
import type { ChoiceKey } from '@/types/choices';
import type { ChoiceDecision } from '@/types/choices';
import type { SubclassId } from '@/types/sources';
import { useTranslation } from 'react-i18next';

interface LevelControlsProps {
  /** The class to level up into. Determines hit die and class-level progression. */
  readonly classId: ClassId;
}

export function LevelControls({ classId }: LevelControlsProps) {
  const { t } = useTranslation('common');
  const { t: tg } = useTranslation('gamedata');
  const { level, rows, resolved, bundles, hasDeletedRows, nextRestoreLevel, levelUp, levelDown, undoLevelDown } =
    useCharacterContext();
  const [dialogOpen, setDialogOpen] = useState(false);

  const canLevelUp = level < 20;
  const canLevelDown = level > 1;

  const classData = DND_CLASSES.find((c) => c.id === classId);
  if (!classData) {
    throw new Error(`LevelControls: classId "${classId}" not found in DND_CLASSES — this is a data integrity error`);
  }
  const hitDie = classData.hitDie;
  const className = tg(`classes.${classId}`);
  const targetLevel = level + 1;

  // Find the current subclass for this class (if any)
  const currentSubclassId = (rows.find((r) => r.class_id === classId && r.subclass_id != null && r.deleted_at == null)
    ?.subclass_id ?? null) as SubclassId | null;

  // Collect already-chosen fighting styles from existing build choices
  const alreadyChosenStyles = useMemo((): readonly FightingStyleId[] => {
    const styles: FightingStyleId[] = [];
    for (const row of rows) {
      // Rows removed by a level-down keep their choices until restored; they don't count.
      if (row.choices && row.deleted_at == null) {
        for (const decision of Object.values(row.choices)) {
          if (decision.type === 'fighting-style-choice') {
            styles.push(...(decision.styles as FightingStyleId[]));
          }
        }
      }
    }
    return styles;
  }, [rows]);

  // Merge all decisions from all existing level rows for cross-row dedup (e.g. expertise)
  // Only decisions whose choice is still offered (see liveDecisions) — a stale pick from a
  // switched-away option must not block the same pick elsewhere.
  const allDecisions = useMemo((): Readonly<Record<ChoiceKey, ChoiceDecision>> => {
    const merged: Record<ChoiceKey, ChoiceDecision> = {};
    for (const row of rows) {
      if (row.choices && row.deleted_at == null) {
        Object.assign(merged, row.choices);
      }
    }
    return liveDecisions(merged, bundles);
  }, [rows, bundles]);

  // Feats already on the character (background, species, earlier levels)
  const existingFeats = useMemo((): ReadonlySet<FeatId> => {
    const feats = new Set<FeatId>();
    for (const bundle of bundles) {
      if (bundle.source.origin === 'feat') feats.add(bundle.source.id);
    }
    return feats;
  }, [bundles]);

  // Features already on the character, so a feat's feature-choice can't repeat one (e.g. a
  // Magic Initiate list the background already grants)
  const ownedFeatureIds = useMemo(() => featureIdsOutsideChoice(bundles), [bundles]);

  // Feats the character won't qualify for at the new level
  const unmetPrerequisites = useMemo(
    () => (resolved ? getUnmetFeatPrerequisites(featPrerequisiteContext(resolved, bundles, targetLevel)) : undefined),
    [resolved, bundles, targetLevel]
  );

  const handleConfirmLevelUp = (hpRoll: number, decisions: ReadonlyMap<ChoiceKey, ChoiceDecision>) => {
    levelUp(classId, hpRoll, decisions);
  };

  // Button label changes based on whether we're replacing a soft-deleted level
  const levelUpLabel =
    hasDeletedRows && nextRestoreLevel != null
      ? t('characterSheet.levelManagement.replaceLevelUp', { className, level: targetLevel })
      : t('characterSheet.levelManagement.levelUpTo', { className, level: targetLevel });

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setDialogOpen(true)} disabled={!canLevelUp}>
          {levelUpLabel}
        </Button>

        {canLevelDown && (
          <Button variant="outline" size="sm" onClick={levelDown}>
            {t('characterSheet.levelManagement.levelDown')}
          </Button>
        )}

        {hasDeletedRows && nextRestoreLevel != null && (
          <Button variant="ghost" size="sm" onClick={undoLevelDown}>
            {t('characterSheet.levelManagement.restoreLevel', { level: nextRestoreLevel })}
          </Button>
        )}
      </div>

      <LevelUpDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onConfirm={handleConfirmLevelUp}
        hitDie={hitDie}
        className={className}
        targetLevel={targetLevel}
        classId={classId}
        currentSubclassId={currentSubclassId}
        currentAbilities={resolved?.abilities ?? null}
        alreadyChosenStyles={alreadyChosenStyles}
        resolvedWeaponProficiencies={resolved?.weaponProficiencies ?? []}
        resolvedSkills={resolved?.skills ?? null}
        allDecisions={allDecisions}
        existingFeats={existingFeats}
        ownedFeatureIds={ownedFeatureIds}
        unmetPrerequisites={unmetPrerequisites}
      />
    </>
  );
}

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { liveDecisions } from '@/lib/sources/live-decisions';
import {
  featureIdsOutsideChoice,
  takenFeatureOptionIds,
  unavailableFeatsOutsideChoice,
} from '@/lib/sources/choice-availability';
import { AsiAllocator } from '@/components/character-sheet/AsiAllocator';
import { ExpertiseChoicePicker } from '@/components/character-sheet/ExpertiseChoicePicker';
import { FightingStylePicker } from '@/components/character-sheet/FightingStylePicker';
import { DamageTypePicker } from '@/components/character-sheet/DamageTypePicker';
import { SubclassPicker } from '@/components/character-sheet/SubclassPicker';
import { ChoicePicker } from '@/components/character-builder/ChoicePicker';
import { getProficientSkills } from '@/lib/proficient-skills';
import { useCharacterContext } from '@/hooks/useCharacterContext';
import { collectBundles } from '@/lib/sources';
import { featPrerequisiteContext, getUnmetFeatPrerequisites } from '@/lib/sources/feat-prerequisites';
import { resolveCharacter } from '@/lib/resolver';
import { collectGrantsByType } from '@/lib/resolver/helpers';
import { useAllChoiceGrants } from '@/lib/use-all-choice-grants';
import type { PendingChoice, ResolvedCharacter } from '@/types/resolved';
import type { ChoiceDecision, ChoiceKey } from '@/types/choices';
import { countPickableSpells } from '@/lib/sources/spells';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Renders the right picker for any pending choice; ChoicePicker is the fallback. */
export function PendingChoiceRow({
  choice,
  currentDecision,
  onDecide,
  onClear,
  decisions,
}: {
  choice: PendingChoice;
  currentDecision: ChoiceDecision | undefined;
  onDecide: (key: ChoiceKey, decision: ChoiceDecision) => void;
  onClear: (key: ChoiceKey) => void;
  /** Live decisions (see liveDecisions), computed once by the panel. */
  decisions: Readonly<Record<ChoiceKey, ChoiceDecision>>;
}) {
  const { resolved, bundles, build } = useCharacterContext();
  const { t: tc } = useTranslation('common');

  // Judge feats against the character without this pick, so the picked feat's own benefits
  // (Heavily Armored's heavy armor training) don't unlock others that would replace it.
  const unmetPrerequisites = useMemo(() => {
    if (choice.type !== 'feat-choice' || !build) return undefined;
    const choices = { ...build.choices };
    delete choices[choice.choiceKey];
    const without = collectBundles({ ...build, choices });
    const character = resolveCharacter({
      baseAbilities: build.baseAbilities,
      level: build.levels.length,
      bundles: without.bundles,
      choices,
      levels: build.levels,
      expandedFeats: without.expandedFeats,
    });
    return getUnmetFeatPrerequisites(featPrerequisiteContext(character, without.bundles, build.levels.length));
  }, [choice.type, choice.choiceKey, build]);

  if (choice.type === 'subclass') {
    return (
      <SubclassPicker
        choice={choice}
        currentDecision={currentDecision}
        onDecide={(choiceKey, subclassId) => onDecide(choiceKey, { type: 'subclass', subclassId })}
        onClear={onClear}
      />
    );
  }

  if (choice.type === 'fighting-style-choice') {
    return (
      <FightingStylePicker choice={choice} currentDecision={currentDecision} onDecide={onDecide} onClear={onClear} />
    );
  }

  if (choice.type === 'damage-choice') {
    return <DamageTypePicker choice={choice} currentDecision={currentDecision} onDecide={onDecide} onClear={onClear} />;
  }

  if (choice.type === 'asi') {
    if (!resolved) {
      return (
        <Card className="opacity-60">
          <CardContent className="p-4 space-y-1">
            <p className="text-sm text-muted-foreground">{tc('characterSheet.asi.asiTitle')}</p>
            <p className="text-xs text-destructive">{tc('characterSheet.levelUp.abilitiesUnavailable')}</p>
          </CardContent>
        </Card>
      );
    }
    return (
      <AsiAllocator
        choice={choice}
        abilities={resolved.abilities}
        currentDecision={currentDecision}
        onDecide={(choiceKey, allocation) => onDecide(choiceKey, { type: 'asi', allocation })}
        onClear={onClear}
      />
    );
  }

  if (choice.type === 'expertise-choice') {
    // Collect all expertise-choice keys so the picker can dedupe across grants
    // (e.g. rogue L1 + L6 both active simultaneously after a schema migration)
    const allExpertiseChoiceKeys = collectGrantsByType(bundles, 'expertise-choice').map(({ grant }) => grant.key);
    return (
      <ExpertiseChoicePicker
        choice={choice}
        currentDecision={currentDecision}
        allDecisions={decisions}
        allExpertiseChoiceKeys={allExpertiseChoiceKeys}
        resolvedSkills={resolved?.skills ?? ({} as ResolvedCharacter['skills'])}
        onDecide={onDecide}
        onClear={onClear}
      />
    );
  }

  return (
    <ChoicePicker
      choice={choice}
      currentDecision={currentDecision}
      onDecide={onDecide}
      onClear={onClear}
      allDecisions={decisions}
      proficientSkills={getProficientSkills(resolved?.skills)}
      takenOptionIds={
        choice.type === 'feature-choice'
          ? takenFeatureOptionIds(choice.options, featureIdsOutsideChoice(bundles, choice.choiceKey))
          : undefined
      }
      unavailableFeats={
        choice.type === 'feat-choice' ? unavailableFeatsOutsideChoice(bundles, choice.choiceKey) : undefined
      }
      unmetPrerequisites={unmetPrerequisites}
    />
  );
}

/**
 * A pending choice that can't be made because the catalog has nothing to pick from
 * (e.g. a 6th-level Bard spell while the spell catalog stops at 5th level, or a list
 * whose every spell is already known).
 */
export function isUnfillableChoice(
  choice: PendingChoice,
  allDecisions: Readonly<Record<ChoiceKey, ChoiceDecision>> = {}
): boolean {
  return (
    choice.type === 'spell-choice' &&
    countPickableSpells(choice.spellList, choice.spellLevel, choice.choiceKey, allDecisions) === 0
  );
}

export function UnfillableChoicesNote({ choices }: { readonly choices: readonly PendingChoice[] }) {
  const { t } = useTranslation('common');
  return (
    <div className="space-y-1" data-testid="unfillable-choices">
      <p className="text-sm font-medium text-muted-foreground">{t('characterSheet.pendingChoices.unavailableTitle')}</p>
      <p className="text-xs text-muted-foreground">{t('characterSheet.pendingChoices.unavailableDescription')}</p>
      <ul className="list-disc pl-5 text-xs text-muted-foreground">
        {choices.map((choice) => (
          <li key={choice.choiceKey}>
            {choice.type === 'spell-choice'
              ? t('characterBuilder.pendingChoices.spellChoiceLeveled', {
                  count: choice.count,
                  level: choice.spellLevel,
                })
              : choice.type}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PendingChoicesPanel() {
  const { t } = useTranslation('common');
  const { resolved, build, bundles, makeChoice, clearChoice } = useCharacterContext();

  // Drive the picker list from grants so resolved pickers stay mounted
  const allChoiceGrants = useAllChoiceGrants();

  const pendingChoices = useMemo(() => resolved?.pendingChoices ?? [], [resolved]);
  const choices = build?.choices ?? {};

  const decisions = useMemo(() => liveDecisions(build?.choices ?? {}, bundles), [build, bundles]);
  const actionable = useMemo(
    () => pendingChoices.filter((c) => !isUnfillableChoice(c, decisions)),
    [pendingChoices, decisions]
  );
  const unfillable = useMemo(
    () => pendingChoices.filter((c) => isUnfillableChoice(c, decisions)),
    [pendingChoices, decisions]
  );

  // Show only choices that have been pending while this sheet is open. Once a choice
  // was pending it stays visible (so a picker doesn't vanish mid-edit when it becomes
  // satisfied), but choices completed in earlier sessions are not re-listed.
  const [seenPendingKeys, setSeenPendingKeys] = useState<ReadonlySet<ChoiceKey>>(() => new Set());
  const actionableKeys = useMemo(() => actionable.map((c) => c.choiceKey), [actionable]);
  // Record newly pending keys during render (React's "adjust state on prop change"
  // pattern) rather than in an effect, so the list is right on the first paint.
  if (!actionableKeys.every((k) => seenPendingKeys.has(k))) {
    setSeenPendingKeys(new Set([...seenPendingKeys, ...actionableKeys]));
  }
  const visibleKeys = new Set<ChoiceKey>([...seenPendingKeys, ...actionableKeys]);

  // Panel is only visible when there are unresolved choices
  if (pendingChoices.length === 0) return null;

  // Nothing the user can act on: a quiet note instead of the amber call to action
  if (actionable.length === 0) {
    return (
      <Card>
        <CardContent className="p-4">
          <UnfillableChoicesNote choices={unfillable} />
        </CardContent>
      </Card>
    );
  }

  const handleDecide = (key: ChoiceKey, decision: ChoiceDecision) => {
    makeChoice(key, decision);
  };

  const handleClear = (key: ChoiceKey) => {
    clearChoice(key);
  };

  return (
    <Card className="border-amber-500/40 bg-amber-50/30 dark:bg-amber-950/10">
      <CardHeader>
        <CardTitle className="text-amber-700 dark:text-amber-400">
          {t('characterBuilder.pendingChoices.title')}
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {t('characterSheet.pendingChoices.description', { count: actionable.length })}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {allChoiceGrants
          .filter((choice) => visibleKeys.has(choice.choiceKey) && !isUnfillableChoice(choice, build?.choices))
          .map((choice) => {
            const currentDecision = choices[choice.choiceKey];
            // Include a hash of the decision in the key so pickers with local state
            // (AsiAllocator, FightingStylePicker, SubclassPicker) remount when the
            // decision is cleared or changed externally.
            const decisionHash = currentDecision ? JSON.stringify(currentDecision) : 'none';
            return (
              <PendingChoiceRow
                key={`${choice.choiceKey}::${decisionHash}`}
                choice={choice}
                currentDecision={currentDecision}
                decisions={decisions}
                onDecide={handleDecide}
                onClear={handleClear}
              />
            );
          })}
        {unfillable.length > 0 && <UnfillableChoicesNote choices={unfillable} />}
      </CardContent>
    </Card>
  );
}

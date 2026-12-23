import {
  isUnfillableChoice,
  PendingChoiceRow,
  UnfillableChoicesNote,
} from '@/components/character-sheet/PendingChoicesPanel';
import { useCharacterContext } from '@/hooks/useCharacterContext';
import { isClaimedByBuilderStep } from '@/lib/character-builder/builder-choice-claims';
import { liveDecisions } from '@/lib/sources/live-decisions';
import { useAllChoiceGrants } from '@/lib/use-all-choice-grants';
import type { ChoiceDecision, ChoiceKey } from '@/types/choices';
import type { PendingChoice } from '@/types/resolved';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Catch-all for pending choices that no builder step renders (#278), e.g. choices from
 * extra level rows, a feat's saving-throw pick, or a subclass damage type. Finalize waits
 * on every pending choice, so without this a choice outside the steps' filters would
 * block it with no way to resolve it. Renders nothing when every pending choice is claimed.
 */
export function OtherChoicesSection() {
  const { t } = useTranslation('common');
  const { resolved, build, bundles, makeChoice, clearChoice } = useCharacterContext();
  const allChoiceGrants = useAllChoiceGrants();

  const choices = useMemo(() => build?.choices ?? {}, [build]);
  const decisions = useMemo(() => liveDecisions(choices, bundles), [choices, bundles]);
  const unclaimedPending = useMemo(
    () => (resolved?.pendingChoices ?? []).filter((c) => !isClaimedByBuilderStep(c)),
    [resolved]
  );
  // Nothing in the catalog to pick (e.g. a spell level past the catalog): listed as a note.
  const unfillable = useMemo(
    () => unclaimedPending.filter((c) => isUnfillableChoice(c, decisions)),
    [unclaimedPending, decisions]
  );

  // Once a choice shows here it stays (so the picker doesn't vanish when it's made and the
  // user can still change it). Seeded with choices already decided on a resumed draft, so
  // those stay editable too. Updated during render, as PendingChoicesPanel does.
  const [seenKeys, setSeenKeys] = useState<ReadonlySet<ChoiceKey>>(
    () =>
      new Set(allChoiceGrants.filter((c) => !isClaimedByBuilderStep(c) && choices[c.choiceKey]).map((c) => c.choiceKey))
  );
  if (!unclaimedPending.every((c) => seenKeys.has(c.choiceKey))) {
    setSeenKeys(new Set([...seenKeys, ...unclaimedPending.map((c) => c.choiceKey)]));
  }

  // Prefer the grant-driven list (it keeps decided choices); add any pending choice it lacks.
  const rows: readonly PendingChoice[] = useMemo(() => {
    const fromGrants = allChoiceGrants.filter((c) => seenKeys.has(c.choiceKey) && !isClaimedByBuilderStep(c));
    const listed = new Set(fromGrants.map((c) => c.choiceKey));
    return [...fromGrants, ...unclaimedPending.filter((c) => !listed.has(c.choiceKey))].filter(
      (c) => !isUnfillableChoice(c, decisions)
    );
  }, [allChoiceGrants, seenKeys, unclaimedPending, decisions]);

  if (rows.length === 0 && unfillable.length === 0) return null;

  const handleDecide = (key: ChoiceKey, decision: ChoiceDecision) => makeChoice(key, decision);

  return (
    <section
      aria-labelledby="builder-other-choices-title"
      className="mb-8 rounded-lg border border-amber-500/40 bg-amber-50/30 p-6 dark:bg-amber-950/10"
      data-testid="builder-other-choices"
    >
      <h2 id="builder-other-choices-title" className="text-lg font-semibold text-amber-700 dark:text-amber-400">
        {t('characterBuilder.otherChoices.title')}
      </h2>
      <p className="mb-4 text-xs text-muted-foreground">{t('characterBuilder.otherChoices.description')}</p>
      <div className="space-y-4">
        {rows.map((choice) => {
          const currentDecision = choices[choice.choiceKey];
          // Remount pickers with local state when the decision changes externally.
          const decisionHash = currentDecision ? JSON.stringify(currentDecision) : 'none';
          return (
            <PendingChoiceRow
              key={`${choice.choiceKey}::${decisionHash}`}
              choice={choice}
              currentDecision={currentDecision}
              decisions={decisions}
              onDecide={handleDecide}
              onClear={clearChoice}
            />
          );
        })}
        {unfillable.length > 0 && <UnfillableChoicesNote choices={unfillable} />}
      </div>
    </section>
  );
}

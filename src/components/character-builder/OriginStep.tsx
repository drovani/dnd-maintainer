import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { useCharacterContext } from '@/hooks/useCharacterContext';
import { useGameData } from '@/hooks/useGameData';
import { type FeatId, type SpeciesId } from '@/lib/dnd-helpers';
import { FEAT_SOURCES, getFeatSource } from '@/lib/sources';
import { liveDecisions } from '@/lib/sources/live-decisions';
import { baseFeatId } from '@/lib/sources/feat-instances';
import { parseChoiceKey } from '@/types/choices';
import { mapNonEmpty } from '@/lib/non-empty';
import { collectGrantsByType } from '@/lib/resolver/helpers';
import { getChoiceSourceName } from '@/lib/character-builder/choice-source-name';
import { deriveOriginFeatInfo } from '@/lib/character-builder/origin-feat-info';
import type { PendingChoice } from '@/types/resolved';
import type { SourceTag } from '@/types/sources';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { ChoicePicker } from './ChoicePicker';
import { LineagePicker } from './LineagePicker';
import { SPECIES_SOURCES } from '@/lib/sources/species';

const MAGIC_INITIATE_FEATURE_PREFIX = 'feat-magic-initiate-';

/** True for grants that come from an origin feat (Magic Initiate, Skilled…), not a level-up feat. */
function isOriginFeatSource(source: SourceTag): boolean {
  return source.origin === 'feat' && getFeatSource(source.id)?.category === 'origin';
}

export function OriginStep() {
  const { t } = useTranslation('gamedata');
  const { t: tc } = useTranslation('common');
  const { campaignSlug } = useParams<{ campaignSlug: string }>();
  const gameData = useGameData(campaignSlug);
  const context = useCharacterContext();
  const { character, bundles, build } = context;

  const background = character.background ?? '';
  const species = character.species as SpeciesId | undefined;
  const hasResolvedSpecies = !!species && SPECIES_SOURCES.some((s) => s.id === species);

  // Extract background grants (shared filter — avoids repeating the chain)
  const backgroundGrants = useMemo(
    () => bundles.filter((b) => b.source.origin === 'background').flatMap((b) => b.grants),
    [bundles]
  );

  // Extract background origin grant info for the badge.
  // deriveOriginFeatInfo handles both shapes (feat grant and direct feat-magic-initiate-* feature),
  // returning { id, namespace } where namespace drives the i18n key prefix.
  const originFeatInfo = deriveOriginFeatInfo(backgroundGrants);

  // Decisions whose choice is still offered — stale picks from a switched-away Magic Initiate
  // list or background must not block the same spell in another picker.
  const decisions = useMemo(() => liveDecisions(build?.choices ?? {}, bundles), [build, bundles]);

  // Feature-choices of origin feats and backgrounds (e.g. the Magic Initiate spell list and
  // spellcasting ability). Collected from the bundles rather than resolved.pendingChoices so the
  // picker stays on screen after a pick and can be changed. Feats taken at level-up are handled
  // by the level-up dialog.
  const featFeatureChoices = useMemo<readonly Extract<PendingChoice, { type: 'feature-choice' }>[]>(() => {
    return collectGrantsByType(bundles, 'feature-choice')
      .filter(({ source }) => source.origin === 'background' || isOriginFeatSource(source))
      .map(({ grant, source }) => ({
        type: 'feature-choice' as const,
        choiceKey: grant.key,
        source,
        options: mapNonEmpty(grant.options, (o) => ({ optionId: o.optionId, featureId: o.featureId })),
        ...(grant.sameOptionOnRepeat ? { sameOptionOnRepeat: true } : {}),
      }));
  }, [bundles]);

  // Magic Initiate lists a background already grants (Acolyte → Cleric, …). A repeat of the feat
  // must use a different list, so these are blocked in the feat's own list picker.
  const backgroundMagicInitiateLists = useMemo(() => {
    const lists = new Set<string>();
    for (const grant of backgroundGrants) {
      if (grant.type === 'feature' && grant.feature.id.startsWith(MAGIC_INITIATE_FEATURE_PREFIX)) {
        lists.add(grant.feature.id.slice(MAGIC_INITIATE_FEATURE_PREFIX.length));
      }
    }
    return lists;
  }, [backgroundGrants]);

  // Species-origin feat-choices (e.g. Human Versatile origin feat picker). Collected from the
  // grant bundles rather than resolved.pendingChoices so the picker STAYS rendered after a feat
  // is chosen — otherwise the selection vanishes and the user can't change a misclick. The
  // ChoicePicker shows the current selection and a Clear button for re-selection.
  const speciesFeatChoices = useMemo<readonly Extract<PendingChoice, { type: 'feat-choice' }>[]>(() => {
    return collectGrantsByType(bundles, 'feat-choice')
      .filter(({ source }) => source.origin === 'species')
      .map(({ grant, source }) => ({
        type: 'feat-choice' as const,
        choiceKey: grant.key,
        source,
        from: grant.from,
        category: grant.category,
      }));
  }, [bundles]);

  // Spell picks granted by the background or an origin feat (e.g. Magic Initiate's cantrips and
  // level 1 spell). Collected from the bundles, like the species feat picker above, so a picker
  // stays on screen after it's filled and the picks can be changed.
  const originSpellChoices = useMemo<readonly Extract<PendingChoice, { type: 'spell-choice' }>[]>(() => {
    return collectGrantsByType(bundles, 'spell-choice')
      .filter(({ source }) => source.origin === 'background' || isOriginFeatSource(source))
      .map(({ grant, source }) => ({
        type: 'spell-choice' as const,
        choiceKey: grant.key,
        source,
        count: grant.count,
        spellList: grant.spellList,
        spellLevel: grant.spellLevel,
      }));
  }, [bundles]);

  // Feats the character already has from any source AND that can't be taken again, so the
  // species origin-feat picker can lock them out (e.g. Soldier grants Savage Attacker, which
  // a Human must not also pick). Repeatable feats (magic-initiate, etc.) stay selectable.
  const unavailableFeats = useMemo<ReadonlySet<FeatId>>(() => {
    const repeatable = new Set(FEAT_SOURCES.filter((f) => f.repeatable).map((f) => f.id));
    const granted = new Set<FeatId>();
    for (const bundle of bundles) {
      for (const grant of bundle.grants) {
        if (grant.type === 'feat' && !repeatable.has(grant.featId)) granted.add(grant.featId);
      }
    }
    for (const featId of build?.feats ?? []) {
      if (!repeatable.has(featId)) granted.add(featId);
    }
    for (const decision of Object.values(build?.choices ?? {})) {
      if (decision?.type === 'feat-choice' && !repeatable.has(decision.featId)) granted.add(decision.featId);
    }
    return granted;
  }, [bundles, build]);

  const backgroundName = background
    ? t(`backgrounds.${background}` as `backgrounds.${string}`, { defaultValue: background })
    : null;

  return (
    <div className="space-y-6">
      {/* Species lineage sub-choice (LineagePicker renders null for species without lineages) */}
      {hasResolvedSpecies && (
        <LineagePicker
          race={species}
          bundles={context.bundles}
          build={context.build}
          makeChoice={context.makeChoice}
          clearChoice={context.clearChoice}
        />
      )}

      {/* Species-origin feat-choice picker (e.g. Human Versatile origin feat) */}
      {speciesFeatChoices.length > 0 && (
        <div className="space-y-4">
          {speciesFeatChoices.map((choice) => (
            <div key={choice.choiceKey}>
              <p className="text-xs text-muted-foreground mb-1">
                {tc('characterBuilder.pendingChoices.fromSource', {
                  source: getChoiceSourceName(choice.choiceKey, t),
                })}
              </p>
              <ChoicePicker
                choice={choice}
                currentDecision={build?.choices[choice.choiceKey]}
                onDecide={(choiceKey, decision) => context.makeChoice(choiceKey, decision)}
                onClear={(choiceKey) => context.clearChoice(choiceKey)}
                allowedFeats={gameData.feats}
                unavailableFeats={unavailableFeats}
              />
            </div>
          ))}
        </div>
      )}

      {!background && (
        <p className="text-sm text-muted-foreground">
          {tc('characterBuilder.backgroundStep.selectBackgroundInBasics')}
        </p>
      )}

      {/* Origin Feat */}
      {background && originFeatInfo && (
        <div className="space-y-2">
          <Label className="text-base font-semibold">{tc('characterBuilder.backgroundStep.originFeatTitle')}</Label>
          <div className="space-y-2 p-3 rounded-md border border-border bg-muted/30">
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="text-sm">
                {originFeatInfo.namespace === 'features'
                  ? t(`features.${originFeatInfo.id}.name` as `features.${string}.name`, {
                      defaultValue: originFeatInfo.id,
                    })
                  : t(`feats.${originFeatInfo.id}.name` as `feats.${string}.name`, {
                      defaultValue: originFeatInfo.id,
                    })}
              </Badge>
              {backgroundName && (
                <span className="text-xs text-muted-foreground">
                  {tc('characterBuilder.backgroundStep.originFeatGranted', { background: backgroundName })}
                </span>
              )}
            </div>
            <p className="text-sm text-foreground">
              {originFeatInfo.namespace === 'features'
                ? t(`features.${originFeatInfo.id}.description` as `features.${string}.description`, {
                    defaultValue: '',
                  })
                : t(`feats.${originFeatInfo.id}.description` as `feats.${string}.description`, {
                    defaultValue: '',
                  })}
            </p>
          </div>
        </div>
      )}

      {/* Tool proficiency choices are owned by the Proficiencies (Details) step to avoid
          duplicating the picker in two places — see ProficienciesStep. */}

      {/* Origin-feat and background feature-choices (e.g. the Magic Initiate spell list and ability) */}
      {featFeatureChoices.length > 0 && (
        <div className="space-y-4">
          {featFeatureChoices.map((choice) => (
            <div key={choice.choiceKey}>
              <p className="text-xs text-muted-foreground mb-1">
                {tc('characterBuilder.pendingChoices.fromSource', {
                  source: getChoiceSourceName(choice.choiceKey, t),
                })}
              </p>
              <ChoicePicker
                choice={choice}
                currentDecision={build?.choices[choice.choiceKey]}
                onDecide={(choiceKey, decision) => context.makeChoice(choiceKey, decision)}
                onClear={(choiceKey) => context.clearChoice(choiceKey)}
                allDecisions={decisions}
                takenOptionIds={
                  baseFeatId(parseChoiceKey(choice.choiceKey).id) === 'magic-initiate'
                    ? backgroundMagicInitiateLists
                    : undefined
                }
              />
            </div>
          ))}
        </div>
      )}

      {/* Spell picks from the background or an origin feat (e.g. Magic Initiate) */}
      {originSpellChoices.length > 0 && (
        <div className="space-y-4">
          {originSpellChoices.map((choice) => (
            <div key={choice.choiceKey}>
              <p className="text-xs text-muted-foreground mb-1">
                {tc('characterBuilder.pendingChoices.fromSource', {
                  source: getChoiceSourceName(choice.choiceKey, t),
                })}
              </p>
              <ChoicePicker
                choice={choice}
                currentDecision={build?.choices[choice.choiceKey]}
                onDecide={(choiceKey, decision) => context.makeChoice(choiceKey, decision)}
                onClear={(choiceKey) => context.clearChoice(choiceKey)}
                allDecisions={decisions}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

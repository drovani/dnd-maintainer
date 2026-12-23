import { AsiOrFeatPicker } from '@/components/character-sheet/AsiOrFeatPicker';
import { DamageTypePicker } from '@/components/character-sheet/DamageTypePicker';
import { ExpertiseChoicePicker } from '@/components/character-sheet/ExpertiseChoicePicker';
import { FightingStylePicker } from '@/components/character-sheet/FightingStylePicker';
import { SubclassPicker } from '@/components/character-sheet/SubclassPicker';
import { ChoicePicker } from '@/components/character-builder/ChoicePicker';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RollingNumber } from '@/components/ui/rolling-number';
import type { AbilityKey, ClassId, FeatId, FightingStyleId, SkillId } from '@/lib/dnd-helpers';
import { featInstanceId, rekeyFeatGrants } from '@/lib/sources/feat-instances';
import { getGrantsForLevel } from '@/lib/sources/level-grants';
import { getFeatSource } from '@/lib/sources';
import { countPickableSpells } from '@/lib/sources/spells';
import { collectChoiceGrantsFromGrants } from '@/lib/use-all-choice-grants';
import { getChoiceSourceName } from '@/lib/character-builder/choice-source-name';
import type { UnmetFeatPrerequisites } from '@/lib/sources/feat-prerequisites';
import { takenFeatureOptionIds } from '@/lib/sources/choice-availability';
import { parseChoiceKey } from '@/types/choices';
import type { ChoiceDecision, ChoiceKey } from '@/types/choices';
import type { FeatureGrant } from '@/types/grants';
import type { PendingChoice, ResolvedCharacter } from '@/types/resolved';
import type { SourceTag, SubclassId } from '@/types/sources';
import { Dices } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getLogger } from '@/lib/logger';

const logger = getLogger('levelup');

interface LevelUpDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onConfirm: (hpRoll: number, decisions: ReadonlyMap<ChoiceKey, ChoiceDecision>) => void;
  /** The hit die sides (e.g. 10 for d10). Used to roll and compute average. */
  readonly hitDie: number;
  /** The translated class name (e.g. "Fighter"). */
  readonly className: string;
  /** The character level the character will advance to. Currently assumes single-class; multiclass will need per-class level calculation. */
  readonly targetLevel: number;
  /** The class being leveled up. */
  readonly classId: ClassId;
  /** The already-chosen subclass (for subclass feature grants at higher levels). */
  readonly currentSubclassId: SubclassId | null;
  /** Current resolved abilities (needed for ASI allocator). */
  readonly currentAbilities: ResolvedCharacter['abilities'] | null;
  /** Fighting styles already chosen by the character (to exclude from picker). */
  readonly alreadyChosenStyles: readonly FightingStyleId[];
  /** Weapon proficiencies from the resolved character — needed for mastery picker dedup. */
  readonly resolvedWeaponProficiencies: readonly { readonly value: string }[];
  /** Resolved skills from the resolved character — needed for expertise picker. */
  readonly resolvedSkills: ResolvedCharacter['skills'] | null;
  /** All decisions already made across all level rows — for expertise cross-dedup. */
  readonly allDecisions: Readonly<Record<ChoiceKey, ChoiceDecision>>;
  /** Feats the character already has. Non-repeatable ones can't be picked again; repeatable ones get their own choice keys. */
  readonly existingFeats?: ReadonlySet<FeatId>;
  /**
   * Feature ids the character already has (e.g. the Magic Initiate list its background grants).
   * A feat's feature-choice option for one of these is blocked, since it would add nothing.
   */
  readonly ownedFeatureIds?: ReadonlySet<string>;
  /** Feats the character doesn't qualify for at `targetLevel`, with the missing requirements. */
  readonly unmetPrerequisites?: UnmetFeatPrerequisites;
}

const NO_FEATS: ReadonlySet<FeatId> = new Set();
const NO_FEATURES: ReadonlySet<string> = new Set();

/** Returns true when a single PendingChoice is satisfied by the given decision map. */
function isChoiceSatisfied(
  choice: PendingChoice,
  decisions: ReadonlyMap<ChoiceKey, ChoiceDecision>,
  allDecisions: Readonly<Record<ChoiceKey, ChoiceDecision>> = {}
): boolean {
  const decision = decisions.get(choice.choiceKey);
  switch (choice.type) {
    case 'asi':
      if (decision?.type !== 'asi') return false;
      return Object.values(decision.allocation).reduce((s, v) => s + (v ?? 0), 0) === choice.points;
    case 'feat-choice':
      return decision?.type === 'feat-choice' && decision.featId.length > 0;
    case 'subclass':
      return decision?.type === 'subclass';
    case 'fighting-style-choice':
      return decision?.type === 'fighting-style-choice' && decision.styles.length >= choice.count;
    case 'damage-choice':
      return decision?.type === 'damage-choice' && decision.damageTypes.length >= choice.count;
    case 'weapon-mastery-choice':
      return decision?.type === 'weapon-mastery-choice' && decision.weaponIds.length >= choice.count;
    case 'expertise-choice':
      if (decision?.type !== 'expertise-choice') return false;
      return decision.skills.length + decision.tools.length === choice.count;
    case 'skill-choice':
      return decision?.type === 'skill-choice' && decision.skills.length >= choice.count;
    case 'tool-choice':
      return decision?.type === 'tool-choice' && decision.tools.length >= choice.count;
    case 'language-choice':
      return decision?.type === 'language-choice' && decision.languages.length >= choice.count;
    case 'saving-throw-choice':
      return decision?.type === 'saving-throw-choice' && decision.savingThrows.length >= choice.count;
    case 'ability-choice':
      return decision?.type === 'ability-choice' && decision.abilities.length >= choice.count;
    case 'spell-choice': {
      // The catalog may hold fewer pickable spells than the grant asks for (it has no
      // 6th–9th level spells yet, and every listed spell may already be known). Cap the requirement at what can
      // actually be picked so an uncatalogued level never blocks a level-up; the
      // resolver still reports the shortfall as a pending choice on the sheet.
      // Spells already chosen under another pick don't count as available either.
      const available = countPickableSpells(choice.spellList, choice.spellLevel, choice.choiceKey, {
        ...allDecisions,
        ...Object.fromEntries(decisions),
      });
      const required = Math.min(choice.count, available);
      if (required === 0) return true;
      return decision?.type === 'spell-choice' && decision.spellIds.length >= required;
    }
    case 'bundle-choice':
      return decision?.type === 'bundle-choice' && decision.bundleId.length > 0;
    case 'lineage-choice':
      return decision?.type === 'lineage-choice' && decision.lineageId.length > 0;
    case 'feature-choice':
      return decision?.type === 'feature-choice' && decision.optionId.length > 0;
    default: {
      const _exhaustive: never = choice;
      logger.warn(`isChoiceSatisfied: unhandled choice type — treating as unsatisfied`, _exhaustive);
      return false;
    }
  }
}

export function LevelUpDialog({
  open,
  onOpenChange,
  onConfirm,
  hitDie,
  className,
  targetLevel,
  classId,
  currentSubclassId,
  currentAbilities,
  alreadyChosenStyles,
  resolvedWeaponProficiencies,
  resolvedSkills,
  allDecisions,
  existingFeats = NO_FEATS,
  ownedFeatureIds = NO_FEATURES,
  unmetPrerequisites,
}: LevelUpDialogProps) {
  const { t } = useTranslation('common');
  const { t: tg } = useTranslation('gamedata');
  const hpAverageGrant = Math.floor(hitDie / 2) + 1;

  const [rolledValue, setRolledValue] = useState<number | null>(null);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [hpSelection, setHpSelection] = useState<number | null>(hpAverageGrant);
  const [decisions, setDecisions] = useState<Map<ChoiceKey, ChoiceDecision>>(new Map());
  const rollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
    };
  }, []);

  const hpRange = useMemo(() => [1, hitDie] as const, [hitDie]);

  const preview = useMemo(
    () => getGrantsForLevel(classId, targetLevel, currentSubclassId),
    [classId, targetLevel, currentSubclassId]
  );

  // Features to display (not choices)
  const featureGrants = useMemo(() => {
    const allGrants = [...preview.classGrants, ...preview.subclassGrants];
    return allGrants.filter((g): g is FeatureGrant => g.type === 'feature');
  }, [preview]);

  // Source tag for this level's grants
  const source: SourceTag = useMemo(
    () => ({ origin: 'class', id: classId, level: targetLevel }),
    [classId, targetLevel]
  );

  // Collect ALL choice-producing grants for this level.
  // Do NOT pass choices/decisions — we want both ASI and companion feat-choice to always appear
  // so AsiOrFeatPicker can offer both options; either-or is enforced by the picker + gate.
  const levelChoices = useMemo(
    () =>
      collectChoiceGrantsFromGrants([...preview.classGrants, ...preview.subclassGrants], source, {
        resolvedWeaponProficiencies: resolvedWeaponProficiencies,
        alreadyClaimedMasteries: new Set(),
        allChosenStyles: [...alreadyChosenStyles],
      }),
    [preview, source, resolvedWeaponProficiencies, alreadyChosenStyles]
  );

  // Pair each ASI choice with its companion feat-choice (same origin/id/index, different category)
  const { asiOrFeatPairs, standaloneChoices } = useMemo(() => {
    const pairs: Array<{
      asiChoice: Extract<PendingChoice, { type: 'asi' }>;
      featChoice: Extract<PendingChoice, { type: 'feat-choice' }>;
    }> = [];
    const pairedFeatKeys = new Set<ChoiceKey>();

    const asiChoices = levelChoices.filter((c): c is Extract<PendingChoice, { type: 'asi' }> => c.type === 'asi');
    const featChoices = levelChoices.filter(
      (c): c is Extract<PendingChoice, { type: 'feat-choice' }> => c.type === 'feat-choice'
    );

    for (const asi of asiChoices) {
      let parsedAsi: ReturnType<typeof parseChoiceKey>;
      try {
        parsedAsi = parseChoiceKey(asi.choiceKey);
      } catch (err) {
        logger.warn(`LevelUpDialog: failed to parse ASI choice key "${asi.choiceKey}" — skipping pair`, err);
        continue;
      }
      const companion = featChoices.find((fc) => {
        let p: ReturnType<typeof parseChoiceKey>;
        try {
          p = parseChoiceKey(fc.choiceKey);
        } catch (err) {
          logger.warn(`LevelUpDialog: failed to parse feat-choice key "${fc.choiceKey}" — skipping`, err);
          return false;
        }
        return p.origin === parsedAsi.origin && p.id === parsedAsi.id && p.index === parsedAsi.index;
      });
      if (companion) {
        pairs.push({ asiChoice: asi, featChoice: companion });
        pairedFeatKeys.add(companion.choiceKey);
      }
    }

    // Standalone choices = everything that is NOT an asi with a companion,
    // and NOT a paired companion feat-choice
    const standalone = levelChoices.filter((c) => {
      if (c.type === 'asi') return false; // all ASIs handled by pairs
      if (c.type === 'feat-choice' && pairedFeatKeys.has(c.choiceKey)) return false;
      return true;
    });

    return { asiOrFeatPairs: pairs, standaloneChoices: standalone };
  }, [levelChoices]);

  // Sub-choices of any feat picked in this dialog (e.g. Skill Expert's ability, skill and
  // expertise picks). They are derived from the current feat decision, so switching feats
  // swaps the list; stale sub-decisions are ignored (see liveDialogDecisions).
  const featSubChoices = useMemo(() => {
    const out: PendingChoice[] = [];
    const context = {
      resolvedWeaponProficiencies: resolvedWeaponProficiencies,
      alreadyClaimedMasteries: new Set<string>(),
      allChosenStyles: [...alreadyChosenStyles],
    };
    for (const choice of levelChoices) {
      if (choice.type !== 'feat-choice') continue;
      const decision = decisions.get(choice.choiceKey);
      if (decision?.type !== 'feat-choice') continue;
      const feat = getFeatSource(decision.featId);
      if (!feat) continue;
      // A second copy of a repeatable feat gets its own choice keys, matching collectBundles.
      const grants =
        feat.repeatable && existingFeats.has(decision.featId)
          ? rekeyFeatGrants(feat.grants, decision.featId, featInstanceId(decision.featId, choice.choiceKey))
          : feat.grants;
      const source = { origin: 'feat', id: decision.featId } as const;
      const featChoices = collectChoiceGrantsFromGrants(grants, source, context);
      out.push(...featChoices);
      // Picks inside the chosen option of a feat's feature-choice (e.g. Magic Initiate's spells)
      for (const grant of grants) {
        if (grant.type !== 'feature-choice') continue;
        const optionDecision = decisions.get(grant.key);
        if (optionDecision?.type !== 'feature-choice') continue;
        const option = grant.options.find((o) => o.optionId === optionDecision.optionId);
        if (option) out.push(...collectChoiceGrantsFromGrants(option.grants, source, context));
      }
    }
    return out;
  }, [levelChoices, decisions, resolvedWeaponProficiencies, alreadyChosenStyles, existingFeats]);

  // Non-repeatable feats the character already has can't be picked again.
  const unavailableFeats = useMemo(() => {
    const out = new Set<FeatId>();
    for (const featId of existingFeats) {
      if (!getFeatSource(featId)?.repeatable) out.add(featId);
    }
    return out;
  }, [existingFeats]);

  // Decisions for choices still on screen. Switching feats or options leaves the old picks in
  // `decisions`; they must not count anywhere (proficiency, dedupe, the gate, or what is saved).
  const keyLiveDecisions = useMemo(() => {
    const liveKeys = new Set([...levelChoices, ...featSubChoices].map((c) => c.choiceKey));
    return new Map([...decisions].filter(([key]) => liveKeys.has(key)));
  }, [decisions, levelChoices, featSubChoices]);

  // Skills picked earlier in this dialog (e.g. Skill Expert's proficiency) count as
  // proficient for expertise pickers, so both halves of a feat can be chosen together.
  const skillsWithDialogPicks = useMemo(() => {
    const base = resolvedSkills ?? ({} as ResolvedCharacter['skills']);
    const picked = [...keyLiveDecisions.values()].flatMap((d) => (d.type === 'skill-choice' ? d.skills : []));
    if (picked.length === 0) return base;
    const next = { ...base };
    for (const skillId of picked) {
      const current = next[skillId];
      if (current && !current.proficient) next[skillId] = { ...current, proficient: true };
    }
    return next;
  }, [resolvedSkills, keyLiveDecisions]);

  // Live decisions with expertise picks trimmed to skills that are still eligible: changing the
  // skill a feat grants drops expertise in the old skill, so the picker asks for a new one
  // instead of holding a pick the character can't use.
  const liveDialogDecisions = useMemo(() => {
    const expertiseChoices = new Map(
      [...levelChoices, ...featSubChoices]
        .filter((c): c is Extract<PendingChoice, { type: 'expertise-choice' }> => c.type === 'expertise-choice')
        .map((c) => [c.choiceKey, c])
    );
    const out = new Map<ChoiceKey, ChoiceDecision>();
    for (const [key, decision] of keyLiveDecisions) {
      const choice = expertiseChoices.get(key);
      if (decision.type !== 'expertise-choice' || !choice) {
        out.set(key, decision);
        continue;
      }
      const skills = decision.skills.filter((id) =>
        choice.from ? choice.from.includes(id) : (skillsWithDialogPicks[id]?.proficient ?? false)
      );
      if (skills.length + decision.tools.length > 0) out.set(key, { ...decision, skills });
    }
    return out;
  }, [keyLiveDecisions, levelChoices, featSubChoices, skillsWithDialogPicks]);

  // Options of a feat's feature-choice the character would already have: from its existing
  // features, or from another feature-choice picked in this dialog.
  const takenOptionsFor = useCallback(
    (choice: Extract<PendingChoice, { type: 'feature-choice' }>): ReadonlySet<string> => {
      const owned = new Set(ownedFeatureIds);
      for (const other of [...standaloneChoices, ...featSubChoices]) {
        if (other.type !== 'feature-choice' || other.choiceKey === choice.choiceKey) continue;
        const decision = liveDialogDecisions.get(other.choiceKey);
        const option =
          decision?.type === 'feature-choice' ? other.options.find((o) => o.optionId === decision.optionId) : undefined;
        if (option) owned.add(option.featureId);
      }
      return takenFeatureOptionIds(choice.options, owned);
    },
    [ownedFeatureIds, standaloneChoices, featSubChoices, liveDialogDecisions]
  );

  // Gate: all choices made?
  const allChoicesMade = useMemo(() => {
    // Check ASI/feat pairs: exactly one of the pair must be satisfied
    for (const { asiChoice, featChoice } of asiOrFeatPairs) {
      const asiSatisfied = isChoiceSatisfied(asiChoice, liveDialogDecisions);
      const featSatisfied = isChoiceSatisfied(featChoice, liveDialogDecisions);
      if (!asiSatisfied && !featSatisfied) return false;
    }
    // Check all standalone choices and the chosen feat's own sub-choices
    for (const choice of [...standaloneChoices, ...featSubChoices]) {
      if (!isChoiceSatisfied(choice, liveDialogDecisions, allDecisions)) return false;
      // A feature-choice pick the character already has (shown blocked) doesn't count
      if (choice.type === 'feature-choice') {
        const decision = liveDialogDecisions.get(choice.choiceKey);
        if (decision?.type === 'feature-choice' && takenOptionsFor(choice).has(decision.optionId)) return false;
      }
    }
    return true;
  }, [asiOrFeatPairs, standaloneChoices, featSubChoices, liveDialogDecisions, allDecisions, takenOptionsFor]);

  const canConfirm = hpSelection !== null && allChoicesMade;

  const handleRoll = useCallback(() => {
    if (isRolling) return;
    setIsRolling(true);
    setHpSelection(null);

    const finalValue = Math.floor(Math.random() * hitDie) + 1;
    let ticks = 0;
    const totalTicks = 12;

    if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
    rollIntervalRef.current = setInterval(() => {
      ticks++;
      if (ticks >= totalTicks) {
        if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
        setRolledValue(finalValue);
        setIsRolling(false);
      }
    }, 60);
  }, [isRolling, hitDie]);

  const handleSelectHp = (value: number) => {
    setHpSelection(value);
  };

  const handleDecide = (key: ChoiceKey, decision: ChoiceDecision) => {
    setDecisions((prev) => {
      const next = new Map(prev);
      next.set(key, decision);
      return next;
    });
  };

  const handleClear = (key: ChoiceKey) => {
    setDecisions((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  };

  const handleConfirm = () => {
    if (hpSelection === null) return;
    // Only commit live decisions; this drops sub-choices left over from a feat the user picked
    // and then swapped for another, and expertise in a skill that is no longer proficient.
    onConfirm(hpSelection, liveDialogDecisions);
    resetState();
    onOpenChange(false);
  };

  const resetState = () => {
    if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
    setRolledValue(null);
    setIsRolling(false);
    setHpSelection(hpAverageGrant);
    setDecisions(new Map());
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) resetState();
    onOpenChange(nextOpen);
  };

  // Merged decisions: allDecisions (from prior levels) + local dialog decisions
  const mergedDecisions = useMemo(
    () => ({ ...allDecisions, ...Object.fromEntries(liveDialogDecisions) }),
    [allDecisions, liveDialogDecisions]
  );

  // Expertise keys for ExpertiseChoicePicker
  // Expertise keys from this level plus every earlier expertise decision, so a skill that
  // already has expertise from a previous level can't be picked again.
  const expertiseKeys = useMemo(() => {
    const keys = new Set<ChoiceKey>(
      standaloneChoices.filter((c) => c.type === 'expertise-choice').map((c) => c.choiceKey)
    );
    for (const [key, decision] of Object.entries(mergedDecisions) as [ChoiceKey, ChoiceDecision][]) {
      if (decision?.type === 'expertise-choice') keys.add(key);
    }
    return [...keys];
  }, [standaloneChoices, mergedDecisions]);

  // Skills the character is already proficient in, so new skill picks aren't wasted on them
  const proficientSkills = useMemo(() => {
    const out = new Set<SkillId>();
    for (const [skillId, skill] of Object.entries(resolvedSkills ?? {})) {
      if (skill.proficient) out.add(skillId as SkillId);
    }
    return out;
  }, [resolvedSkills]);

  // Also counts skills picked by other choices in this dialog, so two picks can't take the same skill
  const proficientSkillsFor = (choiceKey: ChoiceKey): ReadonlySet<SkillId> => {
    const out = new Set(proficientSkills);
    for (const [key, decision] of liveDialogDecisions) {
      if (key !== choiceKey && decision.type === 'skill-choice') decision.skills.forEach((id) => out.add(id));
    }
    return out;
  };

  const abilityTotals = useMemo(() => {
    const out: Partial<Record<AbilityKey, number>> = {};
    for (const [key, ability] of Object.entries(currentAbilities ?? {})) out[key as AbilityKey] = ability.total;
    return out;
  }, [currentAbilities]);

  // Weapons mastered at earlier levels or under another pick in this dialog (a Fighter's level 4
  // mastery and the Weapon Master feat's), so the same weapon can't be picked twice
  const masteriesOutside = (choiceKey: ChoiceKey): readonly string[] =>
    (Object.entries(mergedDecisions) as [ChoiceKey, ChoiceDecision][]).flatMap(([key, decision]) =>
      key !== choiceKey && decision.type === 'weapon-mastery-choice' ? decision.weaponIds : []
    );

  const renderChoice = (choice: PendingChoice) => {
    const currentDecision = liveDialogDecisions.get(choice.choiceKey);

    if (choice.type === 'subclass') {
      return (
        <SubclassPicker
          key={choice.choiceKey}
          choice={choice}
          currentDecision={currentDecision}
          onDecide={(key, subclassId) => handleDecide(key, { type: 'subclass', subclassId })}
          onClear={handleClear}
          autoCommit
        />
      );
    }

    if (choice.type === 'fighting-style-choice') {
      return (
        <FightingStylePicker
          key={choice.choiceKey}
          choice={choice}
          currentDecision={currentDecision}
          onDecide={handleDecide}
          onClear={handleClear}
        />
      );
    }

    if (choice.type === 'damage-choice') {
      return (
        <DamageTypePicker
          key={choice.choiceKey}
          choice={choice}
          currentDecision={currentDecision}
          onDecide={handleDecide}
          onClear={handleClear}
        />
      );
    }

    if (choice.type === 'expertise-choice') {
      return (
        <ExpertiseChoicePicker
          key={choice.choiceKey}
          choice={choice}
          currentDecision={currentDecision}
          allDecisions={mergedDecisions}
          allExpertiseChoiceKeys={expertiseKeys}
          resolvedSkills={skillsWithDialogPicks}
          onDecide={handleDecide}
          onClear={handleClear}
        />
      );
    }

    // Everything else (skill/tool/language/saving-throw/ability/bundle/lineage/feat/feature/weapon-mastery/spell)
    return (
      <ChoicePicker
        key={choice.choiceKey}
        choice={
          choice.type === 'weapon-mastery-choice'
            ? { ...choice, alreadyChosen: masteriesOutside(choice.choiceKey) }
            : choice
        }
        currentDecision={currentDecision}
        onDecide={handleDecide}
        onClear={handleClear}
        allDecisions={mergedDecisions}
        proficientSkills={proficientSkillsFor(choice.choiceKey)}
        abilityTotals={abilityTotals}
        unavailableFeats={choice.type === 'feat-choice' ? unavailableFeats : undefined}
        unmetPrerequisites={unmetPrerequisites}
        takenOptionIds={choice.type === 'feature-choice' ? takenOptionsFor(choice) : undefined}
      />
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {t('characterSheet.levelManagement.levelUpTitle', { className, level: targetLevel })}
          </DialogTitle>
        </DialogHeader>

        {/* Features gained */}
        {featureGrants.length > 0 && (
          <div className="space-y-1">
            {featureGrants.map((grant) => (
              <div key={grant.feature.id} className="rounded-lg border bg-muted/30 p-3">
                <p className="text-sm font-medium text-foreground">
                  {tg(`features.${grant.feature.id}.name`, { defaultValue: grant.feature.id })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tg(`features.${grant.feature.id}.description`, { defaultValue: '' })}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* HP selection */}
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{t('characterSheet.levelManagement.hpRollPrompt')}</p>

          <div className="grid grid-cols-2 gap-2">
            {/* Take average option */}
            <div
              className={`flex flex-col items-center gap-2 rounded-lg border p-3 text-center ${
                hpSelection === hpAverageGrant ? 'border-primary bg-primary/5' : 'bg-muted/30'
              }`}
            >
              <p className="text-sm font-medium text-foreground">{t('characterSheet.levelManagement.takeAverage')}</p>
              <p className="text-xs text-muted-foreground">
                {t('characterSheet.levelManagement.takeAverageHint', { value: hpAverageGrant })}
              </p>
              <Button
                className="mt-auto"
                variant={hpSelection === hpAverageGrant ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleSelectHp(hpAverageGrant)}
              >
                {hpSelection === hpAverageGrant ? t('buttons.selected') : t('buttons.select')}
              </Button>
            </div>
            {/* Roll HP option */}
            <div
              className={`flex flex-col items-center gap-2 rounded-lg border p-3 text-center ${
                hpSelection !== null && hpSelection === rolledValue ? 'border-primary bg-primary/5' : 'bg-muted/30'
              }`}
            >
              <p className="text-sm font-medium text-foreground">{t('characterSheet.levelManagement.rollHp')}</p>
              <p className="text-xs text-muted-foreground">
                {t('characterSheet.levelManagement.rollHpHint', { die: hitDie })}
              </p>
              {(isRolling || rolledValue !== null) && (
                <RollingNumber
                  value={rolledValue}
                  isRolling={isRolling}
                  range={hpRange}
                  className="text-lg font-bold text-foreground tabular-nums"
                />
              )}
              <div className="flex flex-row gap-1 mt-auto">
                <Button variant="outline" size="sm" onClick={handleRoll} disabled={isRolling}>
                  <Dices className={`size-4 mr-1 ${isRolling ? 'animate-spin' : ''}`} />
                  {rolledValue !== null && !isRolling
                    ? t('buttons.reRoll')
                    : t('characterSheet.levelManagement.rollHp')}
                </Button>
                {rolledValue !== null && !isRolling && (
                  <Button
                    size="sm"
                    variant={hpSelection === rolledValue ? 'default' : 'outline'}
                    onClick={() => handleSelectHp(rolledValue)}
                  >
                    {hpSelection === rolledValue ? t('buttons.selected') : t('buttons.select')}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ASI / feat pairs */}
        {asiOrFeatPairs.map(({ asiChoice, featChoice }) =>
          currentAbilities ? (
            <AsiOrFeatPicker
              key={asiChoice.choiceKey}
              asiChoice={asiChoice}
              featChoice={featChoice}
              abilities={currentAbilities}
              asiDecision={liveDialogDecisions.get(asiChoice.choiceKey)}
              featDecision={liveDialogDecisions.get(featChoice.choiceKey)}
              onDecide={handleDecide}
              onClear={handleClear}
              unavailableFeats={unavailableFeats}
              unmetPrerequisites={unmetPrerequisites}
            />
          ) : (
            <p key={asiChoice.choiceKey} className="text-sm text-destructive">
              {t('characterSheet.levelUp.abilitiesUnavailable')}
            </p>
          )
        )}

        {/* Sub-choices of a feat picked above */}
        {featSubChoices.length > 0 && (
          <p className="text-sm font-semibold">
            {t('characterBuilder.pendingChoices.fromSource', {
              source: getChoiceSourceName(featSubChoices[0].choiceKey, tg),
            })}
          </p>
        )}
        {featSubChoices.map(renderChoice)}

        {/* All other choice types */}
        {standaloneChoices.map(renderChoice)}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={() => handleOpenChange(false)}>
            {t('buttons.cancel')}
          </Button>
          <Button disabled={!canConfirm} onClick={handleConfirm}>
            {t('characterSheet.levelManagement.confirmLevelUp')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

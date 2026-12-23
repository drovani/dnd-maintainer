import { getLogger } from '@/lib/logger';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ABILITY_KEYS,
  DND_LANGUAGES,
  DND_SKILLS,
  type AbilityKey,
  type LanguageId,
  type SkillId,
  type ToolProficiencyId,
} from '@/lib/dnd-helpers';
import type { FeatId } from '@/lib/dnd-helpers';
import { getItemDef, getItemNameKey, WEAPON_CATALOG } from '@/lib/sources/items';
import { getBundleDef, getBundleNameKey, getItemsForSlot, resolveBundleRef } from '@/lib/sources/bundles';
import { FEAT_SOURCES } from '@/lib/sources';
import type { FeatSource } from '@/lib/sources';
import type { FeatCategory } from '@/types/sources';
import { getSpellsForList } from '@/lib/sources/spells';
import type { SpellId } from '@/types/spells';
import type { ChoiceDecision, ChoiceKey } from '@/types/choices';
import type { UnmetFeatPrerequisites } from '@/lib/sources/feat-prerequisites';
import type { FeatPrerequisite } from '@/types/sources';
import type { BundleSlot, ItemDef, SlotFilter } from '@/types/items';
import type { PendingChoice } from '@/types/resolved';
import { getGrantIcon } from '@/lib/class-icons';
import type { TFunction } from 'i18next';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const logger = getLogger('choice-picker');

type GamedataT = TFunction<'gamedata'>;

interface ChoicePickerProps {
  readonly choice: PendingChoice;
  readonly currentDecision: ChoiceDecision | undefined;
  readonly onDecide: (key: ChoiceKey, decision: ChoiceDecision) => void;
  readonly onClear: (key: ChoiceKey) => void;
  /**
   * Optional filtered feat list from useGameData. When provided, only feats in
   * this list are shown for feat-choice prompts, PLUS the currently chosen feat
   * (no-data-loss union). Falls back to the full FEAT_SOURCES when undefined.
   */
  readonly allowedFeats?: readonly FeatSource[];
  /**
   * Feat ids the character already has from another source and that cannot be
   * taken again (non-repeatable), not counting this choice's own pick (see
   * unavailableFeatsOutsideChoice). For feat-choice prompts these are shown but
   * disabled, so e.g. a Human can't pick a feat their background already granted.
   */
  readonly unavailableFeats?: ReadonlySet<FeatId>;
  /**
   * Feats the character doesn't qualify for, with the missing requirements (see
   * getUnmetFeatPrerequisites). Shown but disabled, with what each one requires.
   */
  readonly unmetPrerequisites?: UnmetFeatPrerequisites;
  /**
   * Every decision the character has made so far. Used by spell-choice prompts to
   * block spells already picked under another spell-choice (no duplicates).
   */
  readonly allDecisions?: Readonly<Record<ChoiceKey, ChoiceDecision>>;
  /**
   * Skills the character is already proficient in. Skill-choice prompts dim them so a new
   * proficiency isn't wasted (unless too few other skills are left to fill the pick).
   */
  readonly proficientSkills?: ReadonlySet<SkillId>;
  /** Current ability score totals. Ability-choice prompts dim abilities already at 20. */
  readonly abilityTotals?: Readonly<Partial<Record<AbilityKey, number>>>;
  /**
   * Feature-choice options whose feature the character already has from elsewhere (the Magic
   * Initiate list a background grants, or one another copy of the feat took). Shown but blocked;
   * if the saved pick is one of them it shows unselected, so the user picks an available option.
   * Compute with featureIdsOutsideChoice + takenFeatureOptionIds.
   */
  readonly takenOptionIds?: ReadonlySet<string>;
}

const ABILITY_SCORE_MAX = 20;

const ALL_SKILL_IDS: readonly SkillId[] = DND_SKILLS.map((s) => s.id);
const ALL_LANGUAGE_IDS: readonly LanguageId[] = DND_LANGUAGES;
const ALL_ABILITY_KEYS: readonly AbilityKey[] = ABILITY_KEYS;

function isSkillId(id: string): id is SkillId {
  return (ALL_SKILL_IDS as readonly string[]).includes(id);
}

function isAbilityKey(id: string): id is AbilityKey {
  return (ALL_ABILITY_KEYS as readonly string[]).includes(id);
}

function isLanguageId(id: string): id is LanguageId {
  return (ALL_LANGUAGE_IDS as readonly string[]).includes(id);
}

export function ChoicePicker({
  choice,
  currentDecision,
  onDecide,
  onClear,
  allowedFeats,
  unavailableFeats,
  unmetPrerequisites,
  allDecisions,
  proficientSkills,
  abilityTotals,
  takenOptionIds,
}: ChoicePickerProps) {
  const { t } = useTranslation('gamedata');
  const { t: tc } = useTranslation('common');

  if (choice.type === 'skill-choice') {
    const rawPool = choice.from ?? ALL_SKILL_IDS;
    const pool: readonly SkillId[] = rawPool.filter(isSkillId);
    const current = currentDecision?.type === 'skill-choice' ? currentDecision.skills : [];
    const atMax = current.length >= choice.count;
    // A proficiency you already have can't be gained twice, so those skills are greyed out,
    // unless that would leave too few to finish the choice; then every skill stays open.
    const stillNeeded = choice.count - current.length;
    const openSkills = pool.filter((id) => !current.includes(id) && !(proficientSkills?.has(id) ?? false)).length;
    const blockProficient = openSkills >= stillNeeded;

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">
            {tc('characterBuilder.pendingChoices.skillChoice', { count: choice.count })}
          </p>
          <Badge variant="outline" className="text-xs">
            {current.length} / {choice.count}
          </Badge>
        </div>
        <div className="space-y-1">
          {pool.map((skillId) => {
            const isSelected = current.includes(skillId);
            const alreadyProficient = blockProficient && !isSelected && (proficientSkills?.has(skillId) ?? false);
            const isDisabled = (atMax && !isSelected) || alreadyProficient;
            return (
              <div
                key={skillId}
                className={`flex items-center gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-muted/50${alreadyProficient && !isSelected ? ' opacity-60' : ''}`}
              >
                <Checkbox
                  id={`choice-skill-${choice.choiceKey}-${skillId}`}
                  checked={isSelected}
                  disabled={isDisabled}
                  onCheckedChange={(checked) => {
                    const next = checked ? [...current, skillId] : current.filter((s) => s !== skillId);
                    if (next.length === 0) {
                      onClear(choice.choiceKey);
                    } else {
                      onDecide(choice.choiceKey, { type: 'skill-choice', skills: next });
                    }
                  }}
                />
                <Label htmlFor={`choice-skill-${choice.choiceKey}-${skillId}`} className="flex-1 cursor-pointer">
                  {t(`skills.${skillId}`)}
                  {alreadyProficient && !isSelected && (
                    <Badge variant="secondary" className="text-xs ml-2">
                      {tc('characterBuilder.hints.alreadyProficient')}
                    </Badge>
                  )}
                </Label>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (choice.type === 'ability-choice') {
    const rawPool = choice.from ?? ALL_ABILITY_KEYS;
    const pool: readonly AbilityKey[] = rawPool.filter(isAbilityKey);
    const current = currentDecision?.type === 'ability-choice' ? currentDecision.abilities : [];
    const atMax = current.length >= choice.count;
    // Dim abilities already at 20, unless that would leave too few to fill the pick (e.g. Durable
    // only offers CON); then the pick stays possible and the badge still explains the lost +1.
    const isCapped = (abilityKey: AbilityKey) => (abilityTotals?.[abilityKey] ?? 0) >= ABILITY_SCORE_MAX;
    const blockCapped = pool.filter((a) => !isCapped(a)).length >= choice.count;

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">
            {tc('characterBuilder.pendingChoices.abilityChoice', { count: choice.count, bonus: choice.bonus })}
          </p>
          <Badge variant="outline" className="text-xs">
            {current.length} / {choice.count}
          </Badge>
        </div>
        <div className="space-y-1">
          {pool.map((abilityKey) => {
            const isSelected = current.includes(abilityKey);
            // A score already at 20 can't go higher, so the +1 would be lost
            const atCap = isCapped(abilityKey);
            const isDisabled = (atMax || (atCap && blockCapped)) && !isSelected;
            return (
              <div
                key={abilityKey}
                className={`flex items-center gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-muted/50${atCap && !isSelected ? ' opacity-60' : ''}`}
              >
                <Checkbox
                  id={`choice-ability-${choice.choiceKey}-${abilityKey}`}
                  checked={isSelected}
                  disabled={isDisabled}
                  onCheckedChange={(checked) => {
                    const next = checked ? [...current, abilityKey] : current.filter((a) => a !== abilityKey);
                    if (next.length === 0) {
                      onClear(choice.choiceKey);
                    } else {
                      onDecide(choice.choiceKey, { type: 'ability-choice', abilities: next });
                    }
                  }}
                />
                <Label htmlFor={`choice-ability-${choice.choiceKey}-${abilityKey}`} className="flex-1 cursor-pointer">
                  {t(`abilities.${abilityKey}`)}
                  {atCap && !isSelected && (
                    <Badge variant="secondary" className="text-xs ml-2">
                      {tc('characterBuilder.hints.abilityAtMax')}
                    </Badge>
                  )}
                </Label>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (choice.type === 'saving-throw-choice') {
    const rawPool = choice.from ?? ALL_ABILITY_KEYS;
    const pool: readonly AbilityKey[] = rawPool.filter(isAbilityKey);
    const current = currentDecision?.type === 'saving-throw-choice' ? currentDecision.savingThrows : [];
    const atMax = current.length >= choice.count;

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">
            {tc('characterBuilder.pendingChoices.savingThrowChoice', { count: choice.count })}
          </p>
          <Badge variant="outline" className="text-xs">
            {current.length} / {choice.count}
          </Badge>
        </div>
        <div className="space-y-1">
          {pool.map((abilityKey) => {
            const isSelected = current.includes(abilityKey);
            const isDisabled = atMax && !isSelected;
            return (
              <div
                key={abilityKey}
                className="flex items-center gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-muted/50"
              >
                <Checkbox
                  id={`choice-save-${choice.choiceKey}-${abilityKey}`}
                  checked={isSelected}
                  disabled={isDisabled}
                  onCheckedChange={(checked) => {
                    const next = checked ? [...current, abilityKey] : current.filter((a) => a !== abilityKey);
                    if (next.length === 0) {
                      onClear(choice.choiceKey);
                    } else {
                      onDecide(choice.choiceKey, { type: 'saving-throw-choice', savingThrows: next });
                    }
                  }}
                />
                <Label htmlFor={`choice-save-${choice.choiceKey}-${abilityKey}`} className="flex-1 cursor-pointer">
                  {t(`abilities.${abilityKey}`)}
                </Label>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (choice.type === 'language-choice') {
    const rawPool = choice.from ?? ALL_LANGUAGE_IDS;
    const pool: readonly LanguageId[] = rawPool.filter(isLanguageId);
    const current = currentDecision?.type === 'language-choice' ? currentDecision.languages : [];
    const atMax = current.length >= choice.count;

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">
            {tc('characterBuilder.pendingChoices.languageChoice', { count: choice.count })}
          </p>
          <Badge variant="outline" className="text-xs">
            {current.length} / {choice.count}
          </Badge>
        </div>
        <div className="space-y-1">
          {pool.map((langId) => {
            const isSelected = current.includes(langId);
            const isDisabled = atMax && !isSelected;
            return (
              <div
                key={langId}
                className="flex items-center gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-muted/50"
              >
                <Checkbox
                  id={`choice-lang-${choice.choiceKey}-${langId}`}
                  checked={isSelected}
                  disabled={isDisabled}
                  onCheckedChange={(checked) => {
                    const next = checked ? [...current, langId] : current.filter((l) => l !== langId);
                    if (next.length === 0) {
                      onClear(choice.choiceKey);
                    } else {
                      onDecide(choice.choiceKey, { type: 'language-choice', languages: next });
                    }
                  }}
                />
                <Label htmlFor={`choice-lang-${choice.choiceKey}-${langId}`} className="flex-1 cursor-pointer">
                  {t(`languages.${langId}`)}
                </Label>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (choice.type === 'tool-choice') {
    const rawPool: readonly string[] = choice.from ?? [];
    // Tool IDs come from the source data — use them directly since ToolProficiencyId is not exportable as a set
    const pool = rawPool as readonly ToolProficiencyId[];
    const current = currentDecision?.type === 'tool-choice' ? currentDecision.tools : [];
    const atMax = current.length >= choice.count;

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">
            {tc('characterBuilder.pendingChoices.toolChoice', { count: choice.count })}
          </p>
          <Badge variant="outline" className="text-xs">
            {current.length} / {choice.count}
          </Badge>
        </div>
        <div className="space-y-1">
          {pool.map((toolId) => {
            const isSelected = current.includes(toolId);
            const isDisabled = atMax && !isSelected;
            return (
              <div
                key={toolId}
                className="flex items-center gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-muted/50"
              >
                <Checkbox
                  id={`choice-tool-${choice.choiceKey}-${toolId}`}
                  checked={isSelected}
                  disabled={isDisabled}
                  onCheckedChange={(checked) => {
                    const next = checked ? [...current, toolId] : current.filter((tool) => tool !== toolId);
                    if (next.length === 0) {
                      onClear(choice.choiceKey);
                    } else {
                      onDecide(choice.choiceKey, { type: 'tool-choice', tools: next });
                    }
                  }}
                />
                <Label htmlFor={`choice-tool-${choice.choiceKey}-${toolId}`} className="flex-1 cursor-pointer">
                  {t(`tools.${toolId}`)}
                </Label>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (choice.type === 'lineage-choice') {
    const { speciesId, from } = choice;
    const currentLineageId = currentDecision?.type === 'lineage-choice' ? currentDecision.lineageId : undefined;

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">{tc('characterBuilder.pendingChoices.lineageChoice')}</p>
          <ClearChoiceButton visible={currentLineageId !== undefined} onClick={() => onClear(choice.choiceKey)} />
        </div>
        <div className="space-y-1">
          {from.map((lineageId) => {
            const radioId = `choice-lineage-${choice.choiceKey}-${lineageId}`;
            const labelKey = `lineages.${speciesId}.${lineageId}` as `lineages.${typeof speciesId}.${string}`;
            const label = t(labelKey, { defaultValue: lineageId });
            return (
              <div
                key={lineageId}
                className="flex items-center gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-muted/50"
              >
                <input
                  type="radio"
                  id={radioId}
                  name={`choice-lineage-${choice.choiceKey}`}
                  checked={currentLineageId === lineageId}
                  onChange={() => onDecide(choice.choiceKey, { type: 'lineage-choice', lineageId })}
                  className="size-4 text-primary"
                />
                <Label htmlFor={radioId} className="flex-1 cursor-pointer">
                  {label}
                </Label>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (choice.type === 'feat-choice') {
    const requirementText = (prerequisite: FeatPrerequisite): string => {
      switch (prerequisite.type) {
        case 'level-minimum':
          return tc('characterBuilder.hints.requiresLevel', { level: prerequisite.level });
        case 'ability-minimum':
          return tc('characterBuilder.hints.requiresAbility', {
            abilities: prerequisite.anyOf.map((ability) => t(`abilities.${ability}`)),
            minimum: prerequisite.minimum,
          });
        case 'armor-training':
          return prerequisite.armor === 'shields'
            ? tc('characterBuilder.hints.requiresShieldTraining')
            : tc('characterBuilder.hints.requiresArmorTraining', { armor: t(`armor.${prerequisite.armor}`) });
        case 'spellcasting':
          return tc('characterBuilder.hints.requiresSpellcasting');
      }
    };
    const { from, category } = choice;
    const currentFeatId = currentDecision?.type === 'feat-choice' ? currentDecision.featId : undefined;
    // Base feat source list: use allowedFeats when provided, else full FEAT_SOURCES.
    const featSource = allowedFeats ?? FEAT_SOURCES;
    // Compute the pool: explicit `from` list takes priority; otherwise filter by category.
    // Union with currentFeatId for no-data-loss (keep current selection visible even if its
    // book is now disabled).
    // An Epic Boon slot (level 19) accepts "an Epic Boon feat or another feat of your choice for
    // which you qualify" (SRD 5.2.1). Like the ASI slots, it offers General feats alongside the
    // boons; Origin and Fighting Style feats are not offered and prerequisites are not checked.
    const poolCategories: readonly FeatCategory[] = category === 'epicBoon' ? ['epicBoon', 'general'] : [category];
    const basePool: readonly FeatId[] =
      from ?? featSource.filter((f) => poolCategories.includes(f.category)).map((f) => f.id);
    const pool: readonly FeatId[] =
      currentFeatId && !basePool.includes(currentFeatId) ? [...basePool, currentFeatId] : basePool;

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">{tc('characterBuilder.pendingChoices.featChoice')}</p>
          <ClearChoiceButton visible={currentFeatId !== undefined} onClick={() => onClear(choice.choiceKey)} />
        </div>
        <div className="space-y-1">
          {pool.map((featId) => {
            const radioId = `choice-feat-${choice.choiceKey}-${featId}`;
            const nameKey = `feats.${featId}.name` as `feats.${string}.name`;
            const descKey = `feats.${featId}.description` as `feats.${string}.description`;
            const label = t(nameKey, { defaultValue: featId });
            const description = t(descKey, { defaultValue: '' });
            const isDisabledBook = featId === currentFeatId && !basePool.includes(featId);
            // Already on the character from elsewhere and non-repeatable → show but block it. A
            // saved pick that is blocked shows unselected so it reads as a choice still to make.
            const isAlreadyGranted = unavailableFeats?.has(featId) ?? false;
            // A feat already taken is still applied if its requirements stop being met, so the
            // current pick stays selected and isn't blocked.
            const unmet = featId === currentFeatId ? [] : (unmetPrerequisites?.get(featId) ?? []);
            const isBlocked = isAlreadyGranted || unmet.length > 0;
            return (
              <div
                key={featId}
                className="flex items-start gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-muted/50"
              >
                <input
                  type="radio"
                  id={radioId}
                  name={`choice-feat-${choice.choiceKey}`}
                  checked={currentFeatId === featId && !isAlreadyGranted}
                  disabled={isBlocked}
                  onChange={() => onDecide(choice.choiceKey, { type: 'feat-choice', featId })}
                  className="mt-1 size-4 text-primary disabled:opacity-50"
                />
                <Label
                  htmlFor={radioId}
                  className={`flex-1 ${isBlocked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                >
                  <span className="font-medium">{label}</span>
                  {isDisabledBook && (
                    <Badge variant="destructive" className="text-xs ml-2">
                      {tc('characterBuilder.hints.disabledSourceBook')}
                    </Badge>
                  )}
                  {isAlreadyGranted && (
                    <Badge variant="secondary" className="text-xs ml-2">
                      {tc('characterBuilder.hints.alreadyGranted')}
                    </Badge>
                  )}
                  {!isAlreadyGranted &&
                    unmet.map((prerequisite) => (
                      <Badge key={prerequisite.type} variant="secondary" className="text-xs ml-2">
                        {requirementText(prerequisite)}
                      </Badge>
                    ))}
                  {description ? (
                    <span className="block text-xs text-muted-foreground mt-0.5">{description}</span>
                  ) : null}
                </Label>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (choice.type === 'feature-choice') {
    const currentOptionId = currentDecision?.type === 'feature-choice' ? currentDecision.optionId : undefined;

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">{tc('characterBuilder.pendingChoices.featureChoice')}</p>
          <ClearChoiceButton visible={currentOptionId !== undefined} onClick={() => onClear(choice.choiceKey)} />
        </div>
        <div className="space-y-1">
          {choice.options.map((option) => {
            const radioId = `choice-feature-${choice.choiceKey}-${option.optionId}`;
            const labelKey = `features.${option.featureId}.name` as `features.${string}.name`;
            const descKey = `features.${option.featureId}.description` as `features.${string}.description`;
            const label = t(labelKey, { defaultValue: option.featureId });
            const description = t(descKey, { defaultValue: '' });
            // An option the character already has adds nothing (e.g. a second Magic Initiate on
            // the same list). A saved pick that is taken shows unselected so it reads as pending.
            // Choices that copies may repeat (Magic Initiate's spellcasting ability) are never taken.
            const isTaken = !choice.sameOptionOnRepeat && (takenOptionIds?.has(option.optionId) ?? false);
            return (
              <div
                key={option.optionId}
                className={`flex items-start gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-muted/50${isTaken ? ' opacity-60' : ''}`}
              >
                <input
                  type="radio"
                  id={radioId}
                  name={`choice-feature-${choice.choiceKey}`}
                  checked={currentOptionId === option.optionId && !isTaken}
                  disabled={isTaken}
                  onChange={() => onDecide(choice.choiceKey, { type: 'feature-choice', optionId: option.optionId })}
                  className="mt-1 size-4 text-primary"
                />
                <Label htmlFor={radioId} className={`flex-1 ${isTaken ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                  <span className="font-medium">{label}</span>
                  {isTaken && (
                    <Badge variant="secondary" className="text-xs ml-2">
                      {tc('characterBuilder.hints.alreadyGranted')}
                    </Badge>
                  )}
                  {description ? (
                    <span className="block text-xs text-muted-foreground mt-0.5">{description}</span>
                  ) : null}
                </Label>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (choice.type === 'bundle-choice') {
    const currentBundleId = currentDecision?.type === 'bundle-choice' ? currentDecision.bundleId : undefined;
    const currentSlotPicks = currentDecision?.type === 'bundle-choice' ? currentDecision.slotPicks : {};

    function selectBundle(bundleId: string) {
      onDecide(choice.choiceKey, {
        type: 'bundle-choice',
        bundleId,
        slotPicks: {},
      });
    }

    function updateSlotPick(bundleId: string, slotKey: string, itemId: string) {
      onDecide(choice.choiceKey, {
        type: 'bundle-choice',
        bundleId,
        slotPicks: { ...currentSlotPicks, [slotKey]: itemId },
      });
    }

    const isPackCategory = choice.category === 'pack';
    const grantIcon = getGrantIcon(choice.source, choice.category);

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">{tc('characterBuilder.equipment.choiceLabel')}</p>
          <ClearChoiceButton visible={currentBundleId !== undefined} onClick={() => onClear(choice.choiceKey)} />
        </div>
        <div className={isPackCategory ? 'grid gap-3 sm:grid-cols-2' : 'space-y-2'}>
          {choice.bundleIds.map((bundleId) => {
            let ref: ReturnType<typeof resolveBundleRef>;
            try {
              ref = resolveBundleRef(bundleId);
            } catch (err) {
              logger.warn(`ChoicePicker: skipping unknown bundleId "${bundleId}"`, err);
              return null;
            }
            const isSelected = currentBundleId === bundleId;

            if (isPackCategory && ref.kind === 'pack') {
              return (
                <BundlePackCard
                  key={bundleId}
                  choiceKey={choice.choiceKey}
                  bundleId={bundleId}
                  contents={ref.contents}
                  isSelected={isSelected}
                  icon={grantIcon}
                  onSelect={() => selectBundle(bundleId)}
                />
              );
            }

            return (
              <BundleRadioOption
                key={bundleId}
                choiceKey={choice.choiceKey}
                bundleId={bundleId}
                contents={ref.contents}
                kind={ref.kind}
                isSelected={isSelected}
                icon={grantIcon}
                slotPicks={isSelected ? currentSlotPicks : {}}
                onSelect={() => selectBundle(bundleId)}
                onSlotPick={(slotKey, itemId) => updateSlotPick(bundleId, slotKey, itemId)}
              />
            );
          })}
        </div>
      </div>
    );
  }

  if (choice.type === 'weapon-mastery-choice') {
    const current = currentDecision?.type === 'weapon-mastery-choice' ? currentDecision.weaponIds : [];
    const atMax = current.length >= choice.count;
    const weaponDefMap = new Map(WEAPON_CATALOG.filter((w) => w.mastery !== undefined).map((w) => [w.id, w]));

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">
            {tc('characterBuilder.pendingChoices.weaponMasteryChoice', { count: choice.count })}
          </p>
          <Badge variant="outline" className="text-xs">
            {current.length} / {choice.count}
          </Badge>
        </div>
        <div className="space-y-1">
          {choice.from.map((weaponId) => {
            const weaponDef = weaponDefMap.get(weaponId);
            if (!weaponDef) return null;
            if (!weaponDef.mastery) return null;
            const mastery = weaponDef.mastery;
            const isSelected = current.includes(weaponId);
            const isAlreadyChosen = choice.alreadyChosen.includes(weaponId) && !isSelected;
            const isDisabled = (atMax && !isSelected) || isAlreadyChosen;
            const weaponName = t(getItemNameKey('weapon', weaponId), { defaultValue: weaponId });
            const masteryName = t(`weaponMasteries.${mastery}.name`);
            return (
              <div
                key={weaponId}
                className="flex items-center gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-muted/50"
              >
                <Checkbox
                  id={`choice-mastery-${choice.choiceKey}-${weaponId}`}
                  checked={isSelected}
                  disabled={isDisabled}
                  onCheckedChange={(checked) => {
                    const next = checked ? [...current, weaponId] : current.filter((id) => id !== weaponId);
                    if (next.length === 0) {
                      onClear(choice.choiceKey);
                    } else {
                      onDecide(choice.choiceKey, { type: 'weapon-mastery-choice', weaponIds: next });
                    }
                  }}
                />
                <Label
                  htmlFor={`choice-mastery-${choice.choiceKey}-${weaponId}`}
                  className="flex-1 cursor-pointer flex items-center gap-2"
                >
                  {weaponName}
                  <Badge variant="secondary" className="text-xs font-normal">
                    {masteryName}
                  </Badge>
                </Label>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (choice.type === 'spell-choice') {
    // The catalog has no meaningful order, so list spells alphabetically by display name
    const spellName = (id: string) => t(`spells.${id}.name` as `spells.${string}.name`, { defaultValue: id });
    const pool = [...getSpellsForList(choice.spellList, choice.spellLevel)].sort((a, b) =>
      spellName(a.id).localeCompare(spellName(b.id))
    );
    const current = currentDecision?.type === 'spell-choice' ? currentDecision.spellIds : [];
    const atMax = current.length >= choice.count;
    // Spells already picked under another spell-choice can't be picked again here
    const takenElsewhere = new Set<string>();
    for (const [key, decision] of Object.entries(allDecisions ?? {})) {
      if (key === choice.choiceKey || decision?.type !== 'spell-choice') continue;
      for (const id of decision.spellIds) takenElsewhere.add(id);
    }

    const choiceLabel =
      choice.spellLevel === 0
        ? tc('characterBuilder.pendingChoices.spellChoice', { count: choice.count })
        : tc('characterBuilder.pendingChoices.spellChoiceLeveled', { count: choice.count, level: choice.spellLevel });

    if (pool.length === 0) {
      return (
        <p className="text-sm text-muted-foreground italic">{tc('characterBuilder.pendingChoices.spellChoiceEmpty')}</p>
      );
    }

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">{choiceLabel}</p>
          <Badge variant="outline" className="text-xs">
            {current.length} / {choice.count}
          </Badge>
          <ClearChoiceButton visible={current.length > 0} onClick={() => onClear(choice.choiceKey)} />
        </div>
        <div className="space-y-1">
          {pool.map((spell) => {
            const isSelected = (current as readonly string[]).includes(spell.id);
            const isTaken = takenElsewhere.has(spell.id);
            // A selected spell stays uncheckable even if it duplicates another pick, so
            // characters saved before this rule can fix their duplicates.
            const isDisabled = (atMax || isTaken) && !isSelected;
            const nameKey = `spells.${spell.id}.name` as `spells.${string}.name`;
            return (
              <div
                key={spell.id}
                className={`flex items-center gap-3 px-2 py-1.5 rounded-md transition-colors ${
                  isDisabled ? 'opacity-60' : 'hover:bg-muted/50'
                }`}
              >
                <Checkbox
                  id={`choice-spell-${choice.choiceKey}-${spell.id}`}
                  checked={isSelected}
                  disabled={isDisabled}
                  onCheckedChange={(checked) => {
                    const next = checked
                      ? ([...current, spell.id] as readonly SpellId[])
                      : (current.filter((id) => id !== spell.id) as readonly SpellId[]);
                    if (next.length === 0) {
                      onClear(choice.choiceKey);
                    } else {
                      onDecide(choice.choiceKey, { type: 'spell-choice', spellIds: next });
                    }
                  }}
                />
                <Label
                  htmlFor={`choice-spell-${choice.choiceKey}-${spell.id}`}
                  className={`flex-1 ${isDisabled ? 'cursor-not-allowed text-muted-foreground' : 'cursor-pointer'}`}
                >
                  <span>{t(nameKey, { defaultValue: spell.id })}</span>
                  {isTaken && !isSelected && (
                    <Badge variant="secondary" className="text-xs ml-2">
                      {tc('characterBuilder.hints.alreadyKnown')}
                    </Badge>
                  )}
                  {isTaken && isSelected && (
                    <span className="block text-xs text-destructive mt-0.5">
                      {tc('characterBuilder.hints.duplicatePick')}
                    </span>
                  )}
                </Label>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // These types have dedicated pickers (AsiAllocator, SubclassPicker, FightingStylePicker,
  // DamageTypePicker, ExpertiseChoicePicker) that PendingChoiceRow dispatches to before falling
  // back here. Listing them keeps the dispatch exhaustive: adding a PendingChoice type fails
  // typecheck until it is handled here or by a dedicated picker.
  switch (choice.type) {
    case 'asi':
    case 'subclass':
    case 'fighting-style-choice':
    case 'damage-choice':
    case 'expertise-choice':
      return (
        <p className="text-sm text-muted-foreground italic">
          {tc('characterBuilder.pendingChoices.unsupported', { type: choice.type })}
        </p>
      );
    default: {
      const unhandled: never = choice;
      logger.error('ChoicePicker received an unknown choice type', unhandled);
      return null;
    }
  }
}

// ---------------------------------------------------------------------------
// Helper components used by the bundle-choice branch
// ---------------------------------------------------------------------------

interface BundleContentItem {
  readonly itemId: string;
  readonly quantity: number;
}

interface BundlePackCardProps {
  readonly choiceKey: ChoiceKey;
  readonly bundleId: string;
  readonly contents: readonly BundleContentItem[];
  readonly isSelected: boolean;
  readonly icon: LucideIcon | null;
  readonly onSelect: () => void;
}

function BundlePackCard({ choiceKey, bundleId, contents, isSelected, icon: Icon, onSelect }: BundlePackCardProps) {
  const { t } = useTranslation('gamedata');
  const packName = t(getItemNameKey('pack', bundleId), { defaultValue: bundleId });
  const radioId = `choice-bundle-${choiceKey}-${bundleId}`;

  return (
    <Card
      size="sm"
      onClick={onSelect}
      className={`cursor-pointer transition-colors hover:bg-muted/30 ${
        isSelected ? 'ring-2 ring-primary bg-primary/5' : ''
      }`}
      data-testid={`bundle-pack-card-${bundleId}`}
    >
      <CardContent className="space-y-2">
        <div className="flex items-start gap-3">
          <input
            type="radio"
            id={radioId}
            name={`choice-bundle-${choiceKey}`}
            checked={isSelected}
            onChange={onSelect}
            className="mt-1 size-4 text-primary"
          />
          <CardTitle className="flex-1">
            <Label htmlFor={radioId} className="cursor-pointer">
              {packName}
            </Label>
          </CardTitle>
          {Icon && <Icon aria-hidden className="size-5 text-muted-foreground shrink-0" />}
        </div>
        <ul className="ml-7 space-y-0.5 text-xs text-muted-foreground">
          {contents.map(({ itemId, quantity }) => {
            const itemDef = getItemDef(itemId);
            const type = itemDef?.type ?? 'gear';
            const name = t(getItemNameKey(type, itemId), { defaultValue: itemId });
            return (
              <li key={itemId}>
                {quantity > 1 ? `${quantity}× ` : ''}
                {name}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

interface BundleRadioOptionProps {
  readonly choiceKey: ChoiceKey;
  readonly bundleId: string;
  readonly contents: readonly BundleContentItem[];
  readonly kind: 'bundle' | 'pack';
  readonly isSelected: boolean;
  readonly icon: LucideIcon | null;
  readonly slotPicks: Readonly<Record<string, string>>;
  readonly onSelect: () => void;
  readonly onSlotPick: (slotKey: string, itemId: string) => void;
}

function BundleRadioOption({
  choiceKey,
  bundleId,
  contents,
  kind,
  isSelected,
  icon: Icon,
  slotPicks,
  onSelect,
  onSlotPick,
}: BundleRadioOptionProps) {
  const { t } = useTranslation('gamedata');
  const { t: tc } = useTranslation('common');

  const fixedItemLabel = contents
    .map(({ itemId, quantity }) => formatItemLabel(itemId, quantity, t))
    .join(` ${tc('characterBuilder.equipment.itemBundleSeparator')} `);

  const bundleName =
    kind === 'pack'
      ? t(getItemNameKey('pack', bundleId), { defaultValue: bundleId })
      : t(getBundleNameKey(bundleId), { defaultValue: bundleId });

  const bundleDef = kind === 'bundle' ? getBundleDef(bundleId) : undefined;
  const slots = bundleDef?.slots ?? [];
  const hasSlots = slots.length > 0;

  // Label for the radio row:
  // - slotted bundles → use the bundle's canonical name ("A martial weapon and a shield")
  // - fixed bundles → fall back to the joined item list if the canonical name is missing
  const radioLabel = hasSlots ? bundleName : fixedItemLabel || bundleName;
  const radioId = `choice-bundle-${choiceKey}-${bundleId}`;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-muted/50">
        <input
          type="radio"
          id={radioId}
          name={`choice-bundle-${choiceKey}`}
          checked={isSelected}
          onChange={onSelect}
          className="size-4 text-primary"
        />
        <Label htmlFor={radioId} className="flex-1 cursor-pointer">
          {radioLabel}
        </Label>
        {Icon && <Icon aria-hidden className="size-5 text-muted-foreground shrink-0" />}
      </div>
      {isSelected && hasSlots && (
        <div className="ml-7 space-y-2">
          {slots.map((slot) => (
            <SlotPicker
              key={slot.slotKey}
              slot={slot}
              value={slotPicks[slot.slotKey]}
              onPick={(itemId) => onSlotPick(slot.slotKey, itemId)}
            />
          ))}
          {contents.length > 0 && (
            <div
              className="rounded-md border border-dashed border-border bg-muted/30 px-3 py-2"
              data-testid={`bundle-fixed-contents-${bundleId}`}
            >
              <p className="text-xs font-semibold uppercase text-muted-foreground mb-1">
                {tc('characterBuilder.equipment.alsoIncludes')}
              </p>
              <ul className="space-y-0.5 text-xs text-foreground">
                {contents.map(({ itemId, quantity }) => (
                  <li key={itemId}>{formatItemLabel(itemId, quantity, t)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface SlotPickerProps {
  readonly slot: BundleSlot;
  readonly value: string | undefined;
  readonly onPick: (itemId: string) => void;
}

function SlotPicker({ slot, value, onPick }: SlotPickerProps) {
  const { t } = useTranslation('gamedata');
  const { t: tc } = useTranslation('common');

  const items = getItemsForSlot(slot.filter);
  const slotLabel = tc(getSlotLabelKey(slot.filter));
  const selectItems = items.map((item) => ({
    value: item.id,
    label: t(getItemNameKey(item.type, item.id), { defaultValue: item.id }),
  }));

  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">
        {tc('characterBuilder.equipment.slotChoosePrompt', { label: slotLabel })}
      </Label>
      <Select
        value={value ?? null}
        onValueChange={(next) => {
          if (next) onPick(next);
        }}
        items={selectItems}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder={tc('characterBuilder.equipment.slotPlaceholder')} />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {formatItemLabel(item.id, 1, t, item)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

function formatItemLabel(itemId: string, quantity: number, t: GamedataT, explicitDef?: ItemDef): string {
  const itemDef = explicitDef ?? getItemDef(itemId);
  const type = itemDef?.type ?? 'gear';
  const name = t(getItemNameKey(type, itemId), { defaultValue: itemId });
  const detail = itemDetailSuffix(itemDef, t);
  const quantityPrefix = quantity > 1 ? `${quantity}× ` : '';
  return `${quantityPrefix}${name}${detail}`;
}

function itemDetailSuffix(itemDef: ItemDef | undefined, t: GamedataT): string {
  if (itemDef?.type === 'weapon') {
    const props = itemDef.properties.map((p) => t(`weaponProperties.${p}`)).join(', ');
    const dmgType = t(`damageTypes.${itemDef.damageType}`);
    return ` (${itemDef.damageDice} ${dmgType}${props ? `, ${props}` : ''})`;
  }
  if (itemDef?.type === 'armor') {
    return ` (AC ${itemDef.baseAc})`;
  }
  return '';
}

/**
 * Returns the typed common.json translation key for a slot's human-readable label.
 * Using literal returns keeps the type narrow for `tc(...)` call sites.
 */
function getSlotLabelKey(
  filter: SlotFilter
):
  | 'characterBuilder.equipment.slotLabels.weaponMartial'
  | 'characterBuilder.equipment.slotLabels.weaponMartialMelee'
  | 'characterBuilder.equipment.slotLabels.weaponMartialRanged'
  | 'characterBuilder.equipment.slotLabels.weaponSimple'
  | 'characterBuilder.equipment.slotLabels.weaponSimpleMelee'
  | 'characterBuilder.equipment.slotLabels.weaponSimpleRanged'
  | 'characterBuilder.equipment.slotLabels.weaponAny'
  | 'characterBuilder.equipment.slotLabels.armorLight'
  | 'characterBuilder.equipment.slotLabels.armorMedium'
  | 'characterBuilder.equipment.slotLabels.armorHeavy'
  | 'characterBuilder.equipment.slotLabels.armorShield'
  | 'characterBuilder.equipment.slotLabels.instrument' {
  if (filter.kind === 'instrument') return 'characterBuilder.equipment.slotLabels.instrument';
  if (filter.kind === 'weapon') {
    if (filter.category === 'martial' && filter.range === 'melee')
      return 'characterBuilder.equipment.slotLabels.weaponMartialMelee';
    if (filter.category === 'martial' && filter.range === 'ranged')
      return 'characterBuilder.equipment.slotLabels.weaponMartialRanged';
    if (filter.category === 'simple' && filter.range === 'melee')
      return 'characterBuilder.equipment.slotLabels.weaponSimpleMelee';
    if (filter.category === 'simple' && filter.range === 'ranged')
      return 'characterBuilder.equipment.slotLabels.weaponSimpleRanged';
    if (filter.category === 'martial') return 'characterBuilder.equipment.slotLabels.weaponMartial';
    if (filter.category === 'simple') return 'characterBuilder.equipment.slotLabels.weaponSimple';
    return 'characterBuilder.equipment.slotLabels.weaponAny';
  }
  if (filter.category === 'shield') return 'characterBuilder.equipment.slotLabels.armorShield';
  if (filter.category === 'light') return 'characterBuilder.equipment.slotLabels.armorLight';
  if (filter.category === 'medium') return 'characterBuilder.equipment.slotLabels.armorMedium';
  if (filter.category === 'heavy') return 'characterBuilder.equipment.slotLabels.armorHeavy';
  const _exhaustive: never = filter.category;
  throw new Error(`Unhandled armor category: ${_exhaustive}`);
}

/**
 * "Clear" action that sits beside a choice's heading. It is always rendered and only
 * hidden when there is nothing to clear, so making a selection never shifts the layout.
 */
function ClearChoiceButton({ visible, onClick }: { readonly visible: boolean; readonly onClick: () => void }) {
  const { t: tc } = useTranslation('common');
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      disabled={!visible}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={visible ? undefined : 'invisible'}
    >
      {tc('characterBuilder.equipment.clearSelection')}
    </Button>
  );
}

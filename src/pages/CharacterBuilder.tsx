import { getLogger } from '@/lib/logger';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AbilitiesStep,
  BackstoryStep,
  BasicsStep,
  ClassStep,
  DetailsStep,
  EquipmentStep,
  OriginStep,
} from '@/components/character-builder';
import type { EquipmentStepEquipmentProps } from '@/components/character-builder/EquipmentStep';
import { CharacterProvider, useCharacterContext } from '@/hooks/useCharacterContext';
import { OtherChoicesSection } from '@/components/character-builder/OtherChoicesSection';
import { useBuilderAutosave } from '@/hooks/useBuilderAutosave';
import type { AutosavePayload } from '@/hooks/useBuilderAutosave';
import { useCharacterBuildLevels, useCharacterItems } from '@/hooks/useCharacterBuild';
import { useCharacter, useCampaignDrafts } from '@/hooks/useCharacters';
import { useCampaignContext } from '@/hooks/useCampaignContext';
import { usePageTitle } from '@/hooks/usePageTitle';
import type { BuilderEquipmentState, Character } from '@/types/database';
import { ChevronLeft, ChevronRight, Save, Trash2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { DND_SPECIES, DND_CLASSES, isBackgroundId } from '@/lib/dnd-helpers';
import { collectClassBundleKeys, parseBuilderEquipment } from '@/lib/gold-equipment';
import type { StepType } from '@/types/character-builder';

const logger = getLogger('character-builder');

const STEPS: { id: StepType }[] = [
  { id: 'basics' },
  { id: 'class' },
  { id: 'origin' },
  { id: 'abilities' },
  { id: 'details' },
  { id: 'equipment' },
  { id: 'backstory' },
];

function renderStep(
  step: StepType,
  goToStep: (s: StepType) => void,
  equipmentProps: EquipmentStepEquipmentProps
): ReactElement {
  switch (step) {
    case 'basics':
      return <BasicsStep onRequestAdvance={goToStep} />;
    case 'class':
      return <ClassStep />;
    case 'origin':
      return <OriginStep />;
    case 'abilities':
      return <AbilitiesStep />;
    case 'details':
      return <DetailsStep />;
    case 'equipment':
      return <EquipmentStep {...equipmentProps} />;
    case 'backstory':
      return <BackstoryStep />;
    default: {
      const _exhaustive: never = step;
      return _exhaustive;
    }
  }
}

function buildSeedCharacter(campaignId: string): Character {
  return {
    id: '',
    slug: '',
    previous_slugs: [],
    campaign_id: campaignId,
    name: '',
    player_name: null,
    character_type: 'pc',
    species: null,
    class: null,
    subclass: null,
    level: 0,
    background: null,
    alignment: null,
    gender: null,
    size: null,
    age: null,
    height: null,
    weight: null,
    eye_color: null,
    hair_color: null,
    skin_color: null,
    hit_points_max: null,
    armor_class: null,
    speed: null,
    proficiency_bonus: null,
    personality_traits: null,
    ideals: null,
    bonds: null,
    flaws: null,
    appearance: null,
    backstory: null,
    notes: null,
    portrait_url: null,
    is_active: true,
    status: 'draft',
    created_at: '',
    updated_at: '',
    weapon_masteries: null,
    heroic_inspiration: false,
    exhaustion_level: 0 as const,
    conditions: [],
    hit_dice_used: null,
    spell_slots_used: null,
    rest_choices: {},
  };
}

function CharacterBuilderInner({ existingCharacterId }: { existingCharacterId?: string }) {
  const { t } = useTranslation('common');
  const { t: tg } = useTranslation('gamedata');
  const { campaignSlug } = useParams<{ campaignSlug: string }>();
  const { campaignId } = useCampaignContext();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState<StepType>('basics');
  // Tracks the furthest step the user has reached. We use this to defer "Before you
  // can finalize" hints until the user has seen every step at least once — otherwise
  // a brand-new character on step 1 shows a wall of expected-missing warnings.
  const [furthestStepIndex, setFurthestStepIndex] = useState(0);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [isAbandoning, setIsAbandoning] = useState(false);
  // Seed the autosave hook with the resumed draft's id so saves UPDATE (not duplicate) it and
  // abandon deletes the right row. On a fresh build this is undefined → first save INSERTs (#247).
  const { saveStatus, saveDraft, finalize, clearStatus, abandon, markSaveError } =
    useBuilderAutosave(existingCharacterId);

  const context = useCharacterContext();
  const { character, rows, resolved, buildError, buildWarnings, isDirty, markSaved, bundles } = context;

  // Buy-with-gold equipment state. Saved on the draft (builder_equipment) so resuming keeps it,
  // and materialized into character_items at finalize. Seeded once from the loaded draft; the
  // provider is keyed per character, so a different draft remounts this component.
  type EquipmentMode = BuilderEquipmentState['mode'];
  type PurchasedItem = BuilderEquipmentState['purchasedItems'][number];
  const [initialEquipment] = useState(() => parseBuilderEquipment(character.builder_equipment));
  const [equipmentMode, setEquipmentMode] = useState<EquipmentMode>(initialEquipment.mode);
  const [startingGoldTotal, setStartingGoldTotal] = useState<number>(initialEquipment.startingGoldTotal);
  const [purchasedItems, setPurchasedItems] = useState<readonly PurchasedItem[]>(initialEquipment.purchasedItems);
  // Bumped on each equipment change; build-row changes use isDirty instead. The ref holds the
  // version the debounced autosave last saved, so a successful save clears exactly the changes
  // it carried, and starting a save causes no re-render (and so no second debounced save).
  // Step-change and retry saves also write the equipment but don't touch the ref; at worst
  // the debounced save then repeats the same write once.
  const [equipmentVersion, setEquipmentVersion] = useState(0);
  const savedEquipmentVersionRef = useRef(0);

  const equipment: BuilderEquipmentState = { mode: equipmentMode, startingGoldTotal, purchasedItems };

  usePageTitle(t('characterBuilder.title'));

  useEffect(() => {
    if (saveStatus !== 'saved') return;
    const timer = setTimeout(() => clearStatus(), 2000);
    return () => clearTimeout(timer);
  }, [saveStatus, clearStatus]);

  // Keep a ref to the latest payload so the debounced save always uses fresh data
  const latestPayloadRef = useRef<AutosavePayload>({ character, rows, resolved, equipment });
  useLayoutEffect(() => {
    latestPayloadRef.current = { character, rows, resolved, equipment };
  });

  // Single source of truth for "required at creation" — drives hasRequiredFields,
  // isReadyToFinalize, and finalizeBlockers so all three stay consistent.
  const REQUIRED_BASE_FIELDS = [
    { present: !!character.name, blocker: 'characterBuilder.finalizeBlockers.missingName' as const },
    { present: !!character.species, blocker: 'characterBuilder.finalizeBlockers.missingSpecies' as const },
    { present: !!character.class, blocker: 'characterBuilder.finalizeBlockers.missingClass' as const },
    { present: !!character.background, blocker: 'characterBuilder.finalizeBlockers.missingBackground' as const },
    { present: !!character.alignment, blocker: 'characterBuilder.finalizeBlockers.missingAlignment' as const },
  ] satisfies ReadonlyArray<{ present: boolean; blocker: Parameters<typeof t>[0] }>;

  // Required fields before any draft can be saved
  const hasRequiredFields = REQUIRED_BASE_FIELDS.every((f) => f.present);

  // Autosave when isDirty changes to true — debounced 500ms, only if required fields present
  useEffect(() => {
    const equipmentUnsaved = equipmentVersion !== savedEquipmentVersionRef.current;
    if ((!isDirty && !equipmentUnsaved) || !hasRequiredFields) return;
    const timer = setTimeout(() => {
      saveDraft(latestPayloadRef.current)
        .then(() => {
          savedEquipmentVersionRef.current = Math.max(savedEquipmentVersionRef.current, equipmentVersion);
          markSaved();
        })
        .catch((err: unknown) => {
          // saveDraft sets saveStatus='error' internally on its own failure. This
          // .catch covers the markSaved() path too: if it fails, we still need
          // the banner so the user knows "saved" on screen is misleading.
          logger.error('Autosave chain error:', err, { characterId: character.id, campaignId: character.campaign_id });
          markSaveError();
        });
    }, 500);
    return () => clearTimeout(timer);
  }, [
    isDirty,
    equipmentVersion,
    hasRequiredFields,
    saveDraft,
    markSaved,
    markSaveError,
    character.id,
    character.campaign_id,
  ]);

  const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep);

  const selectedRace = character.species ? DND_SPECIES.find((s) => s.id === character.species) : null;
  const selectedClass = character.class ? DND_CLASSES.find((c) => c.id === character.class) : null;

  // In Buy-with-Gold mode the class loadout picks are replaced by purchases (switching mode
  // clears them), so they don't block Finalize. Every other pending choice does.
  const skippedLoadoutKeys = new Set<string>(equipmentMode === 'buy-with-gold' ? collectClassBundleKeys(bundles) : []);
  const blockingChoices = (resolved?.pendingChoices ?? []).filter((c) => !skippedLoadoutKeys.has(c.choiceKey));
  const isReadyToFinalize = hasRequiredFields && blockingChoices.length === 0;

  // Surface exactly what's blocking finalize so the user can find and fix it.
  const finalizeBlockers: readonly string[] = [
    ...REQUIRED_BASE_FIELDS.filter((f) => !f.present).map((f) => t(f.blocker)),
    ...blockingChoices.map((pending) =>
      t('characterBuilder.finalizeBlockers.pendingChoice', {
        type: pending.type,
        key: pending.choiceKey,
      })
    ),
  ];

  // Can only leave Basics step once required fields are filled
  const canLeaveBasics = hasRequiredFields;

  const goToStep = (targetStep: StepType) => {
    const targetIndex = STEPS.findIndex((s) => s.id === targetStep);
    if (targetIndex > 0 && !canLeaveBasics) return;
    if (hasRequiredFields) {
      const payload: AutosavePayload = { character, rows, resolved, equipment };
      saveDraft(payload)
        .then(() => markSaved())
        .catch((err: unknown) => {
          // saveDraft sets saveStatus='error' internally on its own failure. This
          // .catch covers the markSaved() path too: if it fails, we still need
          // the banner so the user knows "saved" on screen is misleading.
          logger.error('Autosave chain error:', err, { characterId: character.id, campaignId: character.campaign_id });
          markSaveError();
        });
    }
    setCurrentStep(targetStep);
    setFurthestStepIndex((prev) => Math.max(prev, targetIndex));
  };

  const goNextStep = () => {
    if (currentStepIndex < STEPS.length - 1) goToStep(STEPS[currentStepIndex + 1].id);
  };
  const goPrevStep = () => {
    if (currentStepIndex > 0) goToStep(STEPS[currentStepIndex - 1].id);
  };

  const handleAbandon = async () => {
    if (!campaignId || !campaignSlug) return;
    setIsAbandoning(true);
    try {
      await abandon(campaignId);
      toast.success(t('characterBuilder.abandon.success'));
      navigate(`/campaign/${campaignSlug}/characters`);
    } catch (err) {
      logger.error('Abandon draft failed:', err);
      toast.error(t('characterBuilder.abandon.failed'));
      setIsAbandoning(false);
      setConfirmAbandon(false);
    }
  };

  // Equipment mode handlers
  const handleModeChange = (mode: EquipmentMode) => {
    setEquipmentMode(mode);
    setPurchasedItems([]);
    setEquipmentVersion((v) => v + 1);
    // When switching away from starting-equipment, clear all class-origin bundle choices.
    // Background-origin equipment choices are intentionally left untouched.
    if (mode === 'buy-with-gold') {
      for (const key of collectClassBundleKeys(bundles)) {
        context.clearChoice(key);
      }
    }
  };

  const handleGoldChange = (n: number) => {
    setStartingGoldTotal(n);
    setEquipmentVersion((v) => v + 1);
  };

  const handlePurchase = (itemId: string, costGp: number) => {
    setPurchasedItems((prev) => {
      const existing = prev.find((p) => p.itemId === itemId);
      if (existing) {
        return prev.map((p) => (p.itemId === itemId ? { ...p, quantity: p.quantity + 1 } : p));
      }
      return [...prev, { itemId, quantity: 1, costGp }];
    });
    setEquipmentVersion((v) => v + 1);
  };

  const handleRemovePurchase = (itemId: string) => {
    setPurchasedItems((prev) => prev.filter((p) => p.itemId !== itemId));
    setEquipmentVersion((v) => v + 1);
  };

  const equipmentProps: EquipmentStepEquipmentProps = {
    equipmentMode,
    startingGoldTotal,
    purchasedItems,
    classId: character.class,
    onModeChange: handleModeChange,
    onGoldChange: handleGoldChange,
    onPurchase: handlePurchase,
    onRemovePurchase: handleRemovePurchase,
  };

  const handleFinalize = async () => {
    if (!hasRequiredFields) return;
    setIsFinalizing(true);
    setFinalizeError(null);
    try {
      const payload: AutosavePayload = {
        character,
        rows,
        resolved,
        equipment,
        purchasedItems: equipmentMode === 'buy-with-gold' ? purchasedItems : [],
      };
      const slug = await finalize(payload);
      navigate(`/campaign/${campaignSlug}/character/${slug}`);
    } catch (err) {
      logger.error('Character finalization failed:', err);
      setFinalizeError(err instanceof Error ? err.message : t('errors.unexpectedError'));
    } finally {
      setIsFinalizing(false);
    }
  };

  if (!campaignId || !campaignSlug) {
    return (
      <div className="page-container">
        <p className="text-destructive">{t('characterBuilder.errors.noCampaignId')}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="page-container">
        <h1 className="page-title mb-8 hidden md:block">{t('characterBuilder.title')}</h1>

        {/* Step Indicator */}
        <div className="mb-8">
          <div className="flex items-start">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center flex-1">
                <div className="flex flex-col items-center">
                  <button
                    onClick={() => goToStep(step.id)}
                    disabled={index > 0 && !canLeaveBasics}
                    className={`size-10 rounded-full flex items-center justify-center font-bold transition-colors ${
                      index === currentStepIndex
                        ? 'bg-primary text-primary-foreground'
                        : index < currentStepIndex
                          ? 'bg-green-600 text-white'
                          : index > 0 && !canLeaveBasics
                            ? 'bg-muted text-muted-foreground opacity-50 cursor-not-allowed'
                            : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {index + 1}
                  </button>
                  {/* Labels are hidden on the narrowest viewports so all 7 steps fit (#243.1);
                      the numbered circles + the step content heading convey position there. */}
                  <span className="hidden text-xs text-muted-foreground mt-2 sm:block">
                    {t(`characterBuilder.steps.${step.id}`)}
                  </span>
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={`flex-1 h-1 mx-2 self-start mt-5 ${index < currentStepIndex ? 'bg-green-600' : 'bg-muted'}`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Character Summary */}
        <div className="mb-4 text-center text-lg text-muted-foreground h-7">
          {character.name && selectedRace && selectedClass && (
            <>
              <span className="font-semibold text-foreground">{character.name}</span>
              {' · '}
              {tg(`species.${selectedRace.id}`)}
              {' · '}
              {tg(`classes.${selectedClass.id}`)}
              {character.background && isBackgroundId(character.background) && (
                <> ({tg(`backgrounds.${character.background}`)})</>
              )}
            </>
          )}
        </div>

        {/* Step Content */}
        <Card className="mb-8">
          <CardContent className="p-8">
            <h2 className="text-2xl font-bold mb-6">{t(`characterBuilder.steps.${STEPS[currentStepIndex].id}`)}</h2>
            {renderStep(currentStep, goToStep, equipmentProps)}
          </CardContent>
        </Card>

        <OtherChoicesSection />

        {buildError && (
          <div className="mb-4 p-4 bg-destructive/10 border border-destructive/50 rounded-lg text-destructive text-sm">
            {t('characterSheet.errors.buildFailed', { message: buildError })}
          </div>
        )}

        {buildWarnings.length > 0 && (
          <div className="mb-4 p-4 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-500/40 rounded-lg text-amber-700 dark:text-amber-400 text-sm">
            {t('characterSheet.warnings.buildIncomplete', { message: buildWarnings.join('; ') })}
          </div>
        )}

        {(finalizeError || saveStatus === 'error') && (
          <div className="mb-4 p-4 bg-destructive/10 border border-destructive/50 rounded-lg text-destructive text-sm flex items-center justify-between">
            <span>
              {finalizeError
                ? t('characterBuilder.errors.failedToFinalize', { message: finalizeError })
                : t('characterBuilder.errors.failedToSaveDraft')}
            </span>
            {saveStatus === 'error' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const payload: AutosavePayload = { character, rows, resolved, equipment };
                  saveDraft(payload)
                    .then(() => markSaved())
                    .catch((err: unknown) => {
                      logger.error('Autosave chain error:', err, {
                        characterId: character.id,
                        campaignId: character.campaign_id,
                      });
                      markSaveError();
                    });
                }}
              >
                {t('buttons.retrySave')}
              </Button>
            )}
          </div>
        )}

        {/* Navigation */}
        {/* Only surface finalize blockers once the user has reached the final step.
            Earlier in the flow they would just be a wall of expected-missing warnings. */}
        {furthestStepIndex >= STEPS.length - 1 && !isReadyToFinalize && finalizeBlockers.length > 0 && (
          <div className="mb-3 rounded-md border border-dashed border-amber-500/50 bg-amber-500/5 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
            <p className="font-semibold mb-1">{t('characterBuilder.finalizeBlockers.title')}</p>
            <ul className="space-y-0.5">
              {finalizeBlockers.map((reason, i) => (
                <li key={i}>• {reason}</li>
              ))}
            </ul>
          </div>
        )}
        {/*
          Tab order is Previous → Next → Finalize → Abandon (DOM order).
          Flex `order-*` keeps the visual layout: Previous and Abandon on the left,
          status + Next + Finalize on the right (pushed by the order-3 spacer).
        */}
        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="outline" onClick={goPrevStep} disabled={currentStepIndex === 0} className="order-1">
            <ChevronLeft size={16} />
            {t('buttons.previous')}
          </Button>
          <div className="order-3 flex-1" />
          {saveStatus === 'saving' && (
            <span className="order-4 text-sm text-muted-foreground">{t('characterBuilder.status.saving')}</span>
          )}
          {saveStatus === 'saved' && (
            <span className="order-4 text-sm text-muted-foreground">{t('characterBuilder.status.draftSaved')}</span>
          )}
          {currentStepIndex < STEPS.length - 1 && (
            <Button onClick={goNextStep} disabled={currentStepIndex === 0 && !canLeaveBasics} className="order-5">
              {t('buttons.next')} <ChevronRight size={16} />
            </Button>
          )}
          <Button onClick={handleFinalize} disabled={!isReadyToFinalize} pending={isFinalizing} className="order-6">
            <Save className="size-4" />
            {isFinalizing ? t('buttons.finalizing') : t('buttons.finalizeCharacter')}
          </Button>
          <Button variant="destructive" onClick={() => setConfirmAbandon(true)} className="order-2">
            <Trash2 className="size-4" />
            {t('buttons.abandonCharacter')}
          </Button>
        </div>

        {confirmAbandon && (
          <Dialog
            open
            onOpenChange={(open) => {
              if (!open && !isAbandoning) setConfirmAbandon(false);
            }}
          >
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{t('characterBuilder.abandon.title')}</DialogTitle>
              </DialogHeader>
              <p className="text-sm text-muted-foreground">{t('characterBuilder.abandon.confirm')}</p>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConfirmAbandon(false)} disabled={isAbandoning}>
                  {t('buttons.cancel')}
                </Button>
                <Button variant="destructive" onClick={handleAbandon} pending={isAbandoning}>
                  <Trash2 className="size-4" />
                  {t('buttons.abandonCharacter')}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}

export default function CharacterBuilder() {
  const { campaignSlug, characterSlug } = useParams<{ campaignSlug: string; characterSlug: string }>();
  const { campaignId } = useCampaignContext();
  const { t } = useTranslation('common');

  const navigate = useNavigate();
  const isNew = !characterSlug;
  const {
    data: existingCharacter,
    isLoading: characterLoading,
    error: characterError,
  } = useCharacter(isNew ? undefined : characterSlug);
  const { data: buildRows = [], isLoading: rowsLoading } = useCharacterBuildLevels(
    isNew ? undefined : existingCharacter?.id
  );
  const { data: itemsData = [], isLoading: itemsLoading } = useCharacterItems(
    isNew ? undefined : existingCharacter?.id
  );

  // On a fresh build, offer to resume the most recent in-progress draft instead of silently
  // starting blank (#242). useCampaignDrafts is frozen (staleTime: Infinity) under a key autosave
  // doesn't invalidate, so the banner reflects drafts that existed when the builder opened and
  // never points at the new draft autosave creates for this build. Disabled when not new.
  const [resumeDismissed, setResumeDismissed] = useState(false);
  const { data: campaignDrafts } = useCampaignDrafts(isNew ? (campaignId ?? '') : '');
  const resumableDraft = isNew ? campaignDrafts?.[0] : undefined;

  if (!campaignId || !campaignSlug) {
    return (
      <div className="page-container">
        <p className="text-destructive">{t('characterBuilder.errors.noCampaignId')}</p>
      </div>
    );
  }

  const isLoading = !isNew && (characterLoading || rowsLoading || itemsLoading);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="page-container">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-48 bg-muted rounded" />
            <div className="h-12 w-full bg-muted rounded" />
            <div className="h-96 w-full bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!isNew && (characterError || !existingCharacter || !existingCharacter.id)) {
    return (
      <div className="page-container">
        <p className="text-destructive">
          {t('characterSheet.errors.loadingCharacter', { error: String(characterError) })}
        </p>
      </div>
    );
  }

  // Guard: if the /edit route was reached but the character is no longer a draft (e.g. a stale
  // cached draft list navigated to a now-finalized character), redirect to the character sheet
  // instead of opening the builder and inadvertently autosaving over the finalized row.
  if (!isNew && existingCharacter && existingCharacter.status !== 'draft') {
    return <Navigate to={`/campaign/${campaignSlug}/character/${existingCharacter.slug}`} replace />;
  }

  const initialCharacter = isNew ? buildSeedCharacter(campaignId) : existingCharacter!;
  const initialRows = isNew ? [] : buildRows;
  const initialEquippedItems: string[] = isNew
    ? []
    : itemsData
        .filter((item: { equipped?: boolean; item_id?: string }) => item.equipped)
        .map((item: { item_id?: string }) => item.item_id ?? '');

  return (
    <>
      {resumableDraft && !resumeDismissed && (
        <div className="page-container pt-4">
          <div className="flex flex-col gap-3 rounded-lg border border-amber-500/50 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-foreground">
              {t('characterBuilder.resumeDraft.message', { name: resumableDraft.name })}
            </p>
            <div className="flex shrink-0 gap-2">
              <Button
                size="sm"
                onClick={() => navigate(`/campaign/${campaignSlug}/character/${resumableDraft.slug}/edit`)}
              >
                {t('characterBuilder.resumeDraft.resume')}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setResumeDismissed(true)}>
                {t('characterBuilder.resumeDraft.dismiss')}
              </Button>
            </div>
          </div>
        </div>
      )}
      <CharacterProvider
        key={characterSlug ?? 'new'}
        initialCharacter={initialCharacter}
        initialRows={initialRows}
        initialEquippedItems={initialEquippedItems}
      >
        <CharacterBuilderInner existingCharacterId={initialCharacter.id || undefined} />
      </CharacterProvider>
    </>
  );
}

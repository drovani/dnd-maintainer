import { getLogger } from '@/lib/logger';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

const logger = getLogger('character-context');
import type { Character } from '@/types/database';
import type { AbilityScores } from '@/types/database';
import type { BuildLevelRow } from '@/lib/build-reconstruction';
import type { CharacterBuild, ChoiceDecision, ChoiceKey } from '@/types/choices';
import { parseChoiceKey } from '@/types/choices';
import type { ResolvedCharacter } from '@/types/resolved';
import type { ClassId } from '@/lib/dnd-helpers';
import type { GrantBundle, SubclassId } from '@/types/sources';
import { reconstructBuild } from '@/lib/build-reconstruction';
import { collectBundles, getSpeciesSource } from '@/lib/sources/index';
import { CLASS_SOURCES } from '@/lib/sources/classes';
import { SUBCLASS_IDS_BY_CLASS } from '@/lib/sources/subclasses';
import { findChoiceGrantLevel } from '@/lib/choice-grant-level';
import { resolveCharacter, type PersistedItem } from '@/lib/resolver/index';
import { toast } from 'sonner';
import i18next from 'i18next';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CreationUpdates {
  base_abilities?: AbilityScores;
  ability_method?: 'standard-array' | 'point-buy' | 'rolling';
  choices?: Record<ChoiceKey, ChoiceDecision>;
}

interface CharacterContextValue {
  readonly character: Character;
  readonly rows: readonly BuildLevelRow[];
  readonly build: CharacterBuild | null;
  readonly bundles: readonly GrantBundle[];
  readonly resolved: ResolvedCharacter | null;
  readonly buildError: string | null;
  readonly buildWarnings: readonly string[];
  readonly isDirty: boolean;
  readonly level: number;
  readonly hasDeletedRows: boolean;
  readonly nextRestoreLevel: number | null;
  updateCharacter: (updates: Readonly<Partial<Character>>) => void;
  updateCreation: (updates: Readonly<CreationUpdates>) => void;
  makeChoice: (choiceKey: ChoiceKey, decision: ChoiceDecision) => void;
  clearChoice: (choiceKey: ChoiceKey) => void;
  levelUp: (classId: ClassId, hpRoll: number | null, decisions?: ReadonlyMap<ChoiceKey, ChoiceDecision>) => void;
  levelDown: () => void;
  undoLevelDown: () => void;
  replaceLevel: (oldSequence: number, newClassId: ClassId, newSubclassId: SubclassId | null) => void;
  markSaved: () => void;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const CharacterContext = createContext<CharacterContextValue | null>(null);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function resolveSubclassToClassId(subclassId: string): string {
  for (const [classId, subclassIds] of Object.entries(SUBCLASS_IDS_BY_CLASS)) {
    if ((subclassIds as readonly string[]).includes(subclassId)) return classId;
  }
  throw new Error(`Unknown subclass "${subclassId}" — cannot resolve parent class`);
}

/**
 * Determine which row sequence a choice key belongs to.
 *
 * Key format: `category:origin:id:index`
 * Keys with `:species:`, `:background:`, or `:feat:` go to sequence-0 (the creation row).
 * Keys with `:class:` or `:subclass:` go to the active row of the class level whose grant declares
 * the key (see findChoiceGrantLevel), so a level-down also drops that level's decisions. Keys no
 * grant declares fall back to the class's (or the subclass's parent class's) first active row.
 * Unknown origins cause `parseChoiceKey` to throw.
 * Also throws if origin is 'class' but no active level row exists for the specified class.
 */
export function resolveChoiceSequence(choiceKey: string, rows: readonly BuildLevelRow[]): number {
  const { origin, id: classId } = parseChoiceKey(choiceKey);

  // Species, background, and feat (origin feat) sub-choices are part of character creation and
  // are stored in the creation row's choices JSONB. Feat keys carry a feat id (e.g. "skilled"),
  // not a class id, so they have no level row of their own.
  if (origin === 'species' || origin === 'background' || origin === 'feat') {
    return 0;
  }

  // Prefer the row of the class level that granted the choice, so a level-down drops it.
  const grantLevel = findChoiceGrantLevel(choiceKey);
  if (grantLevel) {
    const grantRow = rows.find(
      (r) =>
        r.sequence !== 0 &&
        r.class_id === grantLevel.classId &&
        r.class_level === grantLevel.classLevel &&
        r.deleted_at == null
    );
    if (grantRow) return grantRow.sequence;
  }

  if (origin === 'subclass') {
    const parentClassId = resolveSubclassToClassId(classId);
    const levelRow = rows.find((r) => r.sequence !== 0 && r.class_id === parentClassId && r.deleted_at == null);
    if (!levelRow) {
      throw new Error(
        `No active level row found for parent class "${parentClassId}" of subclass "${classId}" — cannot store choice "${choiceKey}"`
      );
    }
    return levelRow.sequence;
  }

  // origin === 'class' with no matching grant row — fall back to the first active level row
  const levelRow = rows.find((r) => r.sequence !== 0 && r.class_id === classId && r.deleted_at == null);
  if (!levelRow) {
    throw new Error(`No active level row found for class "${classId}" — cannot store choice "${choiceKey}"`);
  }
  return levelRow.sequence;
}

/**
 * Find the row index where a subclass_id or asi_allocation should be written
 * as a dedicated column (rather than in the JSONB choices column).
 *
 * Returns `{ index }` if found, or `{ index: -1, error }` with a descriptive
 * message if the class source, grant type, or active row cannot be located.
 */
function findGrantRowIndex(
  classId: string,
  grantType: 'subclass' | 'asi',
  grantIndex: number,
  rows: readonly BuildLevelRow[]
): { ok: true; index: number } | { ok: false; error: string } {
  const classSource = CLASS_SOURCES.find((cs) => cs.id === classId);
  if (!classSource) {
    const error = `No class source found for "${classId}"`;
    logger.error(`findGrantRowIndex: ${error}`);
    return { ok: false, error };
  }

  // Collect all class levels that have a matching grant type, then pick the Nth one
  const matchingClassLevels: number[] = [];
  for (let i = 0; i < classSource.levels.length; i++) {
    if (classSource.levels[i].grants.some((g) => g.type === grantType)) {
      matchingClassLevels.push(i + 1);
    }
  }
  if (matchingClassLevels.length === 0) {
    const error = `No ${grantType} grant found in class "${classId}" source data`;
    logger.error(`findGrantRowIndex: ${error}`);
    return { ok: false, error };
  }
  if (grantIndex >= matchingClassLevels.length) {
    const error = `Grant index ${grantIndex} exceeds available ${grantType} grants (${matchingClassLevels.length}) for class "${classId}"`;
    logger.error(`findGrantRowIndex: ${error}`);
    return { ok: false, error };
  }

  const grantClassLevel = matchingClassLevels[grantIndex];
  const idx = rows.findIndex(
    (r) => r.sequence !== 0 && r.class_id === classId && r.class_level === grantClassLevel && r.deleted_at == null
  );
  if (idx === -1) {
    const error = `No active row at class level ${grantClassLevel} for class "${classId}" — character may not be high enough level`;
    logger.error(`findGrantRowIndex: ${error}`);
    return { ok: false, error };
  }
  return { ok: true, index: idx };
}

/**
 * Apply a single choice decision onto a mutable rows array.
 * Returns an error string on failure, or null on success.
 */
function applyDecisionToRows(rows: BuildLevelRow[], choiceKey: ChoiceKey, decision: ChoiceDecision): string | null {
  if (decision.type === 'subclass' || decision.type === 'asi') {
    const { origin, id: classId, index: grantIndex } = parseChoiceKey(choiceKey);
    // Background (and future species) ASIs are stored in the creation row's choices JSONB,
    // not in a class level row's asi_allocation column.
    if (decision.type === 'asi' && (origin === 'background' || origin === 'species')) {
      const idx = rows.findIndex((r) => r.sequence === 0);
      if (idx === -1) return 'No creation row found for background ASI choice';
      rows[idx] = {
        ...rows[idx],
        choices: { ...(rows[idx].choices ?? {}), [choiceKey]: decision },
      };
      return null;
    }
    const result = findGrantRowIndex(classId, decision.type, grantIndex, rows);
    if (!result.ok) return result.error;
    if (decision.type === 'subclass') {
      rows[result.index] = { ...rows[result.index], subclass_id: decision.subclassId };
    } else {
      rows[result.index] = { ...rows[result.index], asi_allocation: decision.allocation as Record<string, number> };
    }
    return null;
  }

  let targetSeq: number;
  try {
    targetSeq = resolveChoiceSequence(choiceKey, rows);
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }

  // A copy left on another active row by an older build (which kept every class choice on the
  // class's first row) — read it before removing it so bundle slot picks can merge with it.
  const legacyCopy = rows.find(
    (r) => r.sequence !== targetSeq && r.deleted_at == null && r.choices && choiceKey in r.choices
  )?.choices?.[choiceKey] as ChoiceDecision | undefined;

  // Drop any such copy so the decision lives in exactly one place.
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.sequence === targetSeq || r.deleted_at != null || !r.choices || !(choiceKey in r.choices)) continue;
    const rest = { ...r.choices };
    delete rest[choiceKey];
    rows[i] = { ...r, choices: rest };
  }

  const idx = rows.findIndex((r) => r.sequence === targetSeq);
  if (idx === -1) return `No row found for sequence ${targetSeq}`;

  // For bundle-choice decisions targeting the same bundle, merge slotPicks with any
  // existing decision so that partial updates from multiple slot pickers compose
  // correctly. This keeps us invariant to stale React closures at the call site.
  let nextDecision: ChoiceDecision = decision;
  if (decision.type === 'bundle-choice') {
    const existing = (rows[idx].choices?.[choiceKey] as ChoiceDecision | undefined) ?? legacyCopy;
    if (existing?.type === 'bundle-choice' && existing.bundleId === decision.bundleId) {
      nextDecision = {
        type: 'bundle-choice',
        bundleId: decision.bundleId,
        slotPicks: { ...existing.slotPicks, ...decision.slotPicks },
      };
    }
  }

  rows[idx] = {
    ...rows[idx],
    choices: { ...(rows[idx].choices ?? {}), [choiceKey]: nextDecision },
  };
  return null;
}

type BuildResult =
  | {
      readonly status: 'ok';
      readonly build: CharacterBuild;
      readonly bundles: readonly GrantBundle[];
      readonly resolved: ResolvedCharacter;
      readonly error: null;
      readonly warnings: readonly string[];
    }
  | {
      readonly status: 'incomplete';
      readonly build: null;
      readonly bundles: readonly GrantBundle[];
      readonly resolved: null;
      readonly error: null;
      readonly warnings: readonly string[];
    }
  | {
      readonly status: 'build-error';
      readonly build: null;
      readonly bundles: readonly GrantBundle[];
      readonly resolved: null;
      readonly error: string;
      readonly warnings: readonly string[];
    }
  | {
      readonly status: 'resolve-error';
      readonly build: CharacterBuild;
      readonly bundles: readonly GrantBundle[];
      readonly resolved: null;
      readonly error: string;
      readonly warnings: readonly string[];
    };

function tryDeriveAndResolve(
  character: Character,
  rows: readonly BuildLevelRow[],
  equippedItems: readonly string[],
  persistedItems?: readonly PersistedItem[],
  useDBInventory?: boolean
): BuildResult {
  // Exclude soft-deleted rows before reconstruction
  const activeRows = rows.filter((r) => r.deleted_at == null);

  // Species is the minimum identity field needed to build anything. When it's missing
  // (new character mid-creation), return an "incomplete" state silently — this is
  // the normal pre-population condition, not an error worth surfacing or logging.
  if (!character.species) {
    return { status: 'incomplete', build: null, bundles: [], resolved: null, error: null, warnings: [] };
  }

  let build: CharacterBuild;
  const reconstructionWarnings: string[] = [];
  try {
    build = reconstructBuild(
      { species: character.species, background: character.background },
      activeRows,
      equippedItems,
      (message) => reconstructionWarnings.push(message)
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown build error';
    logger.error('Failed to reconstruct character build:', { characterId: character.id, error: err });
    return { status: 'build-error', build: null, bundles: [], resolved: null, error: message, warnings: [] };
  }

  const { bundles, warnings: bundleWarnings, expandedFeats } = collectBundles(build);
  if (bundleWarnings.length > 0) {
    logger.warn('collectBundles warnings:', bundleWarnings);
  }
  const warnings: readonly string[] = [...reconstructionWarnings, ...bundleWarnings];

  try {
    const levelRows = activeRows.filter((r) => r.sequence !== 0);
    const level = levelRows.length;
    const resolved = resolveCharacter({
      baseAbilities: build.baseAbilities,
      level,
      bundles,
      choices: build.choices,
      levels: build.levels,
      equippedItemIds: equippedItems,
      persistedItems,
      useDBInventory,
      expandedFeats,
    });
    return { status: 'ok', build, bundles, resolved, error: null, warnings };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown resolver error';
    logger.error('Failed to resolve character:', { characterId: character.id, error: err });
    return { status: 'resolve-error', build, bundles, resolved: null, error: message, warnings };
  }
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

interface CharacterProviderProps {
  readonly initialCharacter: Character;
  readonly initialRows: readonly BuildLevelRow[];
  readonly initialEquippedItems: readonly string[];
  readonly initialPersistedItems?: readonly PersistedItem[];
  readonly useDBInventory?: boolean;
  readonly children: ReactNode;
}

export function CharacterProvider({
  initialCharacter,
  initialRows,
  initialEquippedItems,
  initialPersistedItems,
  useDBInventory,
  children,
}: CharacterProviderProps): React.JSX.Element {
  const [character, setCharacter] = useState<Character>(initialCharacter);
  const [rows, setRows] = useState<readonly BuildLevelRow[]>(() => {
    // Seed a creation row if one doesn't exist so reconstructBuild can always find sequence 0
    if (initialRows.some((r) => r.sequence === 0)) return initialRows;
    const seedRow: BuildLevelRow = {
      sequence: 0,
      base_abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      ability_method: 'standard-array',
      class_id: null,
      class_level: null,
      subclass_id: null,
      asi_allocation: null,
      feat_id: null,
      hp_roll: null,
      choices: {},
      deleted_at: null,
    };
    return [seedRow, ...initialRows];
  });
  // TODO: add a toggleEquipped(itemId) setter so the character sheet can
  // equip/unequip items at runtime. Currently read-only after mount.
  const [equippedItems] = useState<readonly string[]>(initialEquippedItems);
  const [isDirty, setIsDirty] = useState<boolean>(false);

  const {
    build,
    bundles,
    resolved,
    error: buildError,
    warnings: buildWarnings,
  } = useMemo(
    () => tryDeriveAndResolve(character, rows, equippedItems, initialPersistedItems, useDBInventory),
    // initialPersistedItems and useDBInventory are stable (set at mount from DB query results)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [character, rows, equippedItems]
  );

  const level = useMemo(() => rows.filter((r) => r.sequence !== 0 && r.deleted_at == null).length, [rows]);

  const hasDeletedRows = useMemo(() => rows.some((r) => r.deleted_at != null && r.sequence !== 0), [rows]);

  const nextRestoreLevel = useMemo(() => {
    const activeRows = rows.filter((r) => r.deleted_at == null);
    const maxActiveSeq = activeRows.filter((r) => r.sequence !== 0).reduce((m, r) => Math.max(m, r.sequence), 0);
    const nextDeleted = rows
      .filter((r) => r.sequence !== 0 && r.deleted_at != null && r.sequence > maxActiveSeq)
      .sort((a, b) => a.sequence - b.sequence)[0];
    return nextDeleted ? level + 1 : null;
  }, [rows, level]);

  const updateCharacter = useCallback((updates: Readonly<Partial<Character>>) => {
    setCharacter((prev) => {
      const next = { ...prev, ...updates };
      // When species changes, also set size from species source
      if ('species' in updates && updates.species !== prev.species && updates.species) {
        const speciesSource = getSpeciesSource(updates.species);
        if (speciesSource) {
          next.size = speciesSource.defaultSize;
        }
      }
      return next;
    });
    setIsDirty(true);
  }, []);

  const updateCreation = useCallback((updates: Readonly<CreationUpdates>) => {
    setRows((prev) => {
      const creationIdx = prev.findIndex((r) => r.sequence === 0);
      if (creationIdx === -1) {
        // No creation row exists yet — create one
        const newRow: BuildLevelRow = {
          sequence: 0,
          base_abilities: updates.base_abilities ?? null,
          ability_method: updates.ability_method ?? null,
          class_id: null,
          class_level: null,
          subclass_id: null,
          asi_allocation: null,
          feat_id: null,
          hp_roll: null,
          choices: updates.choices ?? null,
          deleted_at: null,
        };
        return [...prev, newRow];
      }
      const existing = prev[creationIdx];
      const updated: BuildLevelRow = {
        ...existing,
        ...(updates.base_abilities !== undefined ? { base_abilities: updates.base_abilities } : {}),
        ...(updates.ability_method !== undefined ? { ability_method: updates.ability_method } : {}),
        ...(updates.choices !== undefined ? { choices: { ...(existing.choices ?? {}), ...updates.choices } } : {}),
      };
      const next = [...prev];
      next[creationIdx] = updated;
      return next;
    });
    setIsDirty(true);
  }, []);

  const makeChoice = useCallback(
    (choiceKey: ChoiceKey, decision: ChoiceDecision) => {
      try {
        const next = [...rows];
        const error = applyDecisionToRows(next, choiceKey, decision);
        if (error) {
          // The error text is for developers; the user sees the translated generic message.
          logger.warn('makeChoice: choice not saved', { choiceKey, error });
          toast.error(i18next.t('common:errors.choiceSaveFailed'));
          return;
        }
        setRows(next);
        setIsDirty(true);
      } catch (err) {
        logger.error('makeChoice failed:', { choiceKey, error: err });
        toast.error(i18next.t('common:errors.choiceSaveFailed'));
      }
    },
    [rows]
  );

  const clearChoice = useCallback(
    (choiceKey: ChoiceKey) => {
      try {
        const { category, origin, id: classId, index: grantIndex } = parseChoiceKey(choiceKey);

        // For subclass and ASI decisions, clear the dedicated column on the target level row
        if (category === 'subclass' || category === 'asi') {
          // Background and species ASIs are stored in the creation row's choices JSONB,
          // not in a class level row's asi_allocation column. Mirror the makeChoice path.
          if (category === 'asi' && (origin === 'background' || origin === 'species')) {
            const idx = rows.findIndex((r) => r.sequence === 0);
            if (idx === -1) {
              logger.warn(`clearChoice: no creation row found for key "${choiceKey}"`);
              return;
            }
            const newChoices = { ...(rows[idx].choices ?? {}) };
            delete newChoices[choiceKey];
            const next = [...rows];
            next[idx] = { ...next[idx], choices: newChoices };
            setRows(next);
            setIsDirty(true);
            return;
          }

          const grantType = category === 'subclass' ? ('subclass' as const) : ('asi' as const);
          const result = findGrantRowIndex(classId, grantType, grantIndex, rows);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          const next = [...rows];
          if (grantType === 'subclass') {
            next[result.index] = { ...next[result.index], subclass_id: null };
          } else {
            next[result.index] = { ...next[result.index], asi_allocation: null };
          }
          const newChoices = { ...(next[result.index].choices ?? {}) };
          delete newChoices[choiceKey];
          next[result.index] = { ...next[result.index], choices: newChoices };
          setRows(next);
          setIsDirty(true);
          return;
        }

        const targetSeq = resolveChoiceSequence(choiceKey, rows);
        const idx = rows.findIndex((r) => r.sequence === targetSeq);
        if (idx === -1) {
          logger.warn(`clearChoice: no row found for key "${choiceKey}" — choice not cleared`);
          toast.error(i18next.t('common:errors.choiceClearFailed'));
          return;
        }
        // Clear the key from every active row: older builds may hold it on the class's first row.
        const next = rows.map((r, i) => {
          if (i !== idx && (r.deleted_at != null || !r.choices || !(choiceKey in r.choices))) return r;
          const newChoices = { ...(r.choices ?? {}) };
          delete newChoices[choiceKey];
          return { ...r, choices: newChoices };
        });
        setRows(next);
        setIsDirty(true);
      } catch (err) {
        logger.error('clearChoice failed:', { choiceKey, error: err });
        toast.error(i18next.t('common:errors.choiceClearFailed'));
      }
    },
    [rows]
  );

  const levelUp = useCallback(
    (classId: ClassId, hpRoll: number | null, decisions?: ReadonlyMap<ChoiceKey, ChoiceDecision>) => {
      // Check if there's a soft-deleted row with a higher sequence we can restore
      const activeRows = rows.filter((r) => r.deleted_at == null);
      const activeLevelRows = activeRows.filter((r) => r.sequence !== 0);

      if (activeLevelRows.length >= 20) {
        toast.warning(i18next.t('common:characterSheet.levelManagement.maxLevelReached'));
        return;
      }

      const maxActiveSeq = activeLevelRows.reduce((m, r) => Math.max(m, r.sequence), 0);

      const nextDeletedRow = rows
        .filter((r) => r.sequence !== 0 && r.deleted_at != null && r.sequence > maxActiveSeq)
        .sort((a, b) => a.sequence - b.sequence)[0];

      let next: BuildLevelRow[];

      if (nextDeletedRow && nextDeletedRow.class_id === classId) {
        // Restore the soft-deleted row
        const idx = rows.findIndex((r) => r.sequence === nextDeletedRow.sequence);
        next = [...rows];
        next[idx] = {
          ...next[idx],
          deleted_at: null,
          hp_roll: hpRoll,
          subclass_id: null,
          asi_allocation: null,
          choices: null,
        };
      } else {
        // No restorable row — append a new one
        const classLevelCount = activeLevelRows.filter((r) => r.class_id === classId).length;
        const maxSeq = rows.reduce((m, r) => Math.max(m, r.sequence), 0);
        const newRow: BuildLevelRow = {
          sequence: maxSeq + 1,
          base_abilities: null,
          ability_method: null,
          class_id: classId,
          class_level: classLevelCount + 1,
          subclass_id: null,
          asi_allocation: null,
          feat_id: null,
          hp_roll: hpRoll,
          choices: null,
          deleted_at: null,
        };
        next = [...rows, newRow];
      }

      // Apply any decisions atomically with the level-up
      if (decisions) {
        for (const [key, decision] of decisions) {
          const error = applyDecisionToRows(next, key, decision);
          if (error) {
            toast.error(error);
          }
        }
      }

      setRows(next);
      setIsDirty(true);
    },
    [rows]
  );

  const levelDown = useCallback(() => {
    // Only consider active (non-deleted) level rows
    const activeLevelRows = rows.filter((r) => r.sequence !== 0 && r.deleted_at == null);
    if (activeLevelRows.length === 0) return;
    const maxActiveSeq = activeLevelRows.reduce((m, r) => Math.max(m, r.sequence), 0);
    const idx = rows.findIndex((r) => r.sequence === maxActiveSeq);
    if (idx === -1) return;
    const removed = rows[idx];
    // Builds saved before choices were stored per level keep every class choice on the class's
    // first row. Move the removed level's decisions onto the removed row so they go with it
    // (undo restores them; leveling up again starts fresh).
    // A decision saved on the removed row whose grant now sits at a lower, still-active level
    // (source data moved it, e.g. Champion's Additional Fighting Style from 10 to 7) moves to
    // that level's row instead, so the character keeps a choice it still qualifies for.
    const movedChoices: Record<string, ChoiceDecision> = {};
    const relocated = new Map<number, Record<string, ChoiceDecision>>();
    for (const [key, decision] of Object.entries(removed.choices ?? {})) {
      const grantLevel = findChoiceGrantLevel(key);
      const homeIdx =
        grantLevel && !(grantLevel.classId === removed.class_id && grantLevel.classLevel === removed.class_level)
          ? rows.findIndex(
              (r, i) =>
                i !== idx &&
                r.sequence !== 0 &&
                r.deleted_at == null &&
                r.class_id === grantLevel.classId &&
                r.class_level === grantLevel.classLevel
            )
          : -1;
      if (homeIdx >= 0) {
        relocated.set(homeIdx, { ...relocated.get(homeIdx), [key]: decision });
      } else {
        movedChoices[key] = decision;
      }
    }
    const next = rows.map((r, i) => {
      const incoming = relocated.get(i);
      // The home row's own decision wins over a relocated copy of the same key.
      const row = incoming ? { ...r, choices: { ...incoming, ...(r.choices ?? {}) } } : r;
      if (i === idx || row.deleted_at != null || !row.choices) return row;
      let changed = false;
      const kept: Record<string, ChoiceDecision> = {};
      for (const [key, decision] of Object.entries(row.choices)) {
        const grantLevel = findChoiceGrantLevel(key);
        if (grantLevel && grantLevel.classId === removed.class_id && grantLevel.classLevel === removed.class_level) {
          movedChoices[key] = decision;
          changed = true;
        } else {
          kept[key] = decision;
        }
      }
      return changed ? { ...row, choices: kept } : row;
    });
    next[idx] = {
      ...removed,
      choices: Object.keys(movedChoices).length > 0 ? movedChoices : relocated.size > 0 ? null : removed.choices,
      deleted_at: new Date().toISOString(),
    };
    setRows(next);
    setIsDirty(true);
  }, [rows]);

  const undoLevelDown = useCallback(() => {
    // Find the next soft-deleted row in ascending sequence order (above the current active max)
    const activeRows = rows.filter((r) => r.deleted_at == null);
    const maxActiveSeq = activeRows.filter((r) => r.sequence !== 0).reduce((m, r) => Math.max(m, r.sequence), 0);
    const nextDeleted = rows
      .filter((r) => r.sequence !== 0 && r.deleted_at != null && r.sequence > maxActiveSeq)
      .sort((a, b) => a.sequence - b.sequence)[0];
    if (!nextDeleted) return;
    const idx = rows.findIndex((r) => r.sequence === nextDeleted.sequence);
    if (idx === -1) return;
    const next = [...rows];
    // Restore the row by clearing its deleted_at timestamp
    next[idx] = { ...next[idx], deleted_at: null };
    setRows(next);
    setIsDirty(true);
  }, [rows]);

  const replaceLevel = useCallback(
    (oldSequence: number, newClassId: ClassId, newSubclassId: SubclassId | null) => {
      const idx = rows.findIndex((r) => r.sequence === oldSequence);
      if (idx === -1) {
        logger.warn(`replaceLevel: no row found for sequence ${oldSequence} — level not replaced`);
        toast.error(i18next.t('common:errors.levelReplaceFailed'));
        return;
      }
      const next = [...rows];
      next[idx] = {
        ...next[idx],
        class_id: newClassId,
        class_level: 1,
        subclass_id: newSubclassId,
        choices: null,
      };
      setRows(next);
      setIsDirty(true);
    },
    [rows]
  );

  const markSaved = useCallback(() => {
    setIsDirty(false);
  }, []);

  const value = useMemo<CharacterContextValue>(
    () => ({
      character,
      rows,
      build,
      bundles,
      resolved,
      buildError,
      buildWarnings,
      isDirty,
      level,
      hasDeletedRows,
      nextRestoreLevel,
      updateCharacter,
      updateCreation,
      makeChoice,
      clearChoice,
      levelUp,
      levelDown,
      undoLevelDown,
      replaceLevel,
      markSaved,
    }),
    [
      character,
      rows,
      build,
      bundles,
      resolved,
      buildError,
      buildWarnings,
      isDirty,
      level,
      hasDeletedRows,
      nextRestoreLevel,
      updateCharacter,
      updateCreation,
      makeChoice,
      clearChoice,
      levelUp,
      levelDown,
      undoLevelDown,
      replaceLevel,
      markSaved,
    ]
  );

  return <CharacterContext.Provider value={value}>{children}</CharacterContext.Provider>;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useCharacterContext(): CharacterContextValue {
  const ctx = useContext(CharacterContext);
  if (!ctx) {
    throw new Error('useCharacterContext must be used within a CharacterProvider');
  }
  return ctx;
}

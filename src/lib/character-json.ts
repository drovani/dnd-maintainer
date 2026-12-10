import { useMatch } from 'react-router-dom';
import type { BuildLevelRow } from '@/lib/build-reconstruction';
import type { Character } from '@/types/database';
import type { ResolvedCharacter } from '@/types/resolved';

/**
 * The document shown by the hidden `<character url>.json` debug view (#321): the stored rows
 * the sheet loaded plus the resolved character, so a resolver or level-up problem can be
 * pasted somewhere in one piece. When the build fails to resolve, `resolved` is null and
 * `meta.buildError` says why; the stored data is still there.
 */
export interface CharacterJsonDocument {
  readonly meta: {
    readonly exportedAt: string;
    readonly appVersion: string;
    readonly buildError: string | null;
  };
  readonly stored: {
    readonly character: Character;
    readonly buildLevels: readonly BuildLevelRow[];
    readonly items: readonly unknown[];
  };
  readonly resolved: ResolvedCharacter | null;
}

export interface CharacterJsonInput {
  readonly character: Character;
  readonly buildLevels: readonly BuildLevelRow[];
  readonly items: readonly unknown[];
  readonly resolved: ResolvedCharacter | null;
  readonly buildError: string | null;
  readonly exportedAt: Date;
  readonly appVersion: string;
}

export function buildCharacterJson(input: CharacterJsonInput): CharacterJsonDocument {
  return {
    meta: {
      exportedAt: input.exportedAt.toISOString(),
      appVersion: input.appVersion,
      buildError: input.buildError,
    },
    stored: {
      character: input.character,
      buildLevels: [...input.buildLevels].sort((a, b) => a.sequence - b.sequence),
      items: input.items,
    },
    resolved: input.resolved,
  };
}

/** Pretty-printed JSON text of the document (2-space indent). */
export function formatCharacterJson(input: CharacterJsonInput): string {
  return JSON.stringify(buildCharacterJson(input), null, 2);
}

/** `ghesh-dcb2b3ee.json` → `ghesh-dcb2b3ee`; null when the slug has no `.json` suffix. */
export function stripJsonSuffix(slug: string | undefined): string | null {
  if (!slug || !slug.endsWith('.json')) return null;
  const base = slug.slice(0, -'.json'.length);
  return base.length > 0 ? base : null;
}

/** The character route; the `.json` view is this route with `.json` on the character slug. */
export const CHARACTER_ROUTE = '/campaign/:campaignSlug/character/:characterSlug';

/** True when the current URL is the hidden character `.json` view. */
export function useIsCharacterJsonView(): boolean {
  const match = useMatch(CHARACTER_ROUTE);
  return stripJsonSuffix(match?.params.characterSlug) !== null;
}

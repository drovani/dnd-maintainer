# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

D&D 5.5e (2024 PHB) Campaign Manager — a React SPA for managing campaigns, characters, sessions, encounters, and DM notes. The target ruleset is the 2024 D&D Player's Handbook. No auth is implemented yet (RLS is enabled but no policies are defined).

## Commands

- `npm run dev` — start Vite dev server on port 5173
- `npm run build` — typecheck with `tsc -b` then build with Vite
- `npm run typecheck` — typecheck only, no build (`tsc -b --noEmit`)
- `npm run lint` — Oxlint with `--max-warnings 0` (config in `.oxlintrc.json`)
- `npm run preview` — preview production build
- `npx supabase <command>` — always run Supabase CLI via `npx` (not bare `supabase`)
- `npm run supabase:reset` — reset the local Supabase database (runs migrations fresh)
- `npm run start` — start local Supabase, regenerate types, and launch Vite dev server
- `npm run stop` — stop the local Supabase instance
- `npm run supabase:types` — regenerate `src/types/supabase.ts` from current schema. Always run after migration changes and before `typecheck`.
- `npm run test` — run Vitest unit tests
- `npm run test:watch` — run tests in watch mode
- `npm run test:coverage` — run tests with v8 coverage report
- `npm run test:bdd` — run the Cucumber BDD suite (default profile, stays green). See `docs/bdd.md`.
- `npm run test:bdd:future` — run spec-ahead BDD scenarios (`@future` profile, expected to fail). See `docs/bdd.md`.
- `npm run coverage:matrix` — regenerate `docs/coverage-matrix.md` from `src/lib/sources/coverage-matrix.ts`
- `npm run uat:checklist` — generate a manual UAT checklist (one row per BDD scenario) from `features/` into `docs/uat-checklist.csv`. Add `-- --format md` (or `both`) for a printable Markdown checklist. See `scripts/gen-uat-checklist.ts`.

### Formatting

Prettier + `oxlint --fix` run automatically on every file Claude writes or edits (see `.claude/settings.json` and `scripts/claude-format-on-save.sh`). Don't hand-format — let the hook normalize style. Manual formatting: `npm run format`. CI check: `npm run format:check`.

## Tech Stack

- **React 19** with TypeScript (strict mode), Vite 8, React Router v7
- **Supabase** for backend (Postgres DB, client in `src/lib/supabase.ts`)
- **TanStack React Query v5** for server state (client in `src/lib/query-client.ts`)
- **Tailwind CSS v4** via `@tailwindcss/vite` plugin (no tailwind.config — uses CSS-first config in `src/index.css`)
- **Lucide React** for icons
- **Sonner** for toast notifications
- **react-i18next** for internationalization (config in `src/lib/i18n.ts`)
- **Oxlint** (`.oxlintrc.json`) with `eslint-plugin-i18next` to catch untranslated literal strings and `scripts/oxlint-local-plugin.mjs` to ban `as never` and raw-HTML sinks. Both use Oxlint's alpha JS plugin support, so `oxlint` is pinned to an exact version
- **Zod** (`zod` v4) for runtime schema validation
- **Vitest** with jsdom and `@testing-library/react` for unit and hook tests
- **Cucumber.js** (with `tsx`) for spec-first BDD acceptance tests in `features/` (see `docs/bdd.md`)

## Architecture

### Path Alias

`@/*` maps to `src/*` (configured in both `tsconfig.json` and `vite.config.ts`). Always use `@/` imports.

### Data Flow

1. **Types**: `src/types/database.ts` — TypeScript interfaces for all domain models (Campaign, Character, Session, Encounter, Note, etc.). These are frontend types; the DB schema lives in `supabase/migrations/`.
2. **Hooks**: `src/hooks/use*.ts` — CQRS-inspired separation: query hooks for reads (`useCampaigns()`, `useCampaign(id)`), mutation hooks for writes. Campaigns and Characters use grouped mutations (`useCampaignMutations()` → `{ create, update, archive }`, `useCharacterMutations()` → `{ create, update, remove }`). Sessions, Encounters, and Notes use individual mutation hooks (`useCreateSession()`, `useUpdateSession()`, `useDeleteSession()`, etc.). `useBuilderAutosave()` handles character builder draft/finalize.
3. **Pages**: `src/pages/` — route-level components. All routes are campaign-scoped (`/campaign/:id/...`).
4. **Components**: `src/components/ui/` — shadcn/ui primitives (Badge, Button, Card, Checkbox, Dialog, Input, Label, Select, Skeleton, Sonner, Switch, Tabs, Textarea, Toggle, ToggleGroup) plus custom AutocompleteInput, GenderToggle, and ValidationError. `src/components/` — layout components (Layout, Sidebar).

### Routing

All routes are defined in `src/App.tsx`. Layout wraps all routes and provides a sidebar with campaign selection. Routes follow `/campaign/:id/<section>` pattern. Global routes (`/settings/theme`, `/export`) exist outside the campaign scope. The character builder lives at `/campaign/:id/character/new` with a 7-step flow (Basics → Abilities → Skills → Class Features → Proficiencies → Equipment → Backstory), autosave via `useBuilderAutosave()`, and dedicated step components in `src/components/character-builder/`. There is no dedicated Spells step in the builder, but spellcasting is resolved: `src/lib/resolver/spellcasting.ts` (`resolveSpellcasting()`) builds a spellcasting profile from `spellcasting` grants, returning `null` only when the build has none.

### Internationalization (i18n)

All user-facing strings must use `react-i18next` translation keys — never hardcode English text in components. `eslint-plugin-i18next` enforces this.

- **Config**: `src/lib/i18n.ts` initializes i18next with bundled JSON resources (no async loading).
- **Namespaces**: `common` (UI strings — buttons, labels, errors) and `gamedata` (D&D reference data — race names, class names, skills, etc.).
- **Translation files**: `src/locales/en/common.json` and `src/locales/en/gamedata.json`.
- **Type safety**: `src/@types/i18next.d.ts` maps `resources` to the JSON files, giving compile-time key checking. Invalid `t('nonexistent.key')` calls fail typecheck. `src/@types/i18next.test-d.ts` guards this: it is a type-only file whose `@ts-expect-error` lines fail typecheck if a dependency upgrade ever widens keys back to `string`.
- **Usage pattern**: `const { t } = useTranslation('common')` for UI strings, `const { t } = useTranslation('gamedata')` for game data. When both are needed in one component, alias one: `const { t: tc } = useTranslation('common')`.
- **Dynamic keys**: Domain ID types (`SpeciesId`, `ClassId`, `AlignmentId`) are narrow enough that template literals like ``t(`species.${speciesId}`)`` typecheck without casts. If a variable is wider than the key union (e.g., `string` from `Object.entries()`), narrow it first rather than using `as never`.
- **ID-based data model**: Species, class, background, alignment, and skill values are stored as lowercase IDs in the database (e.g., `dwarf`, `wizard`, `acolyte`). Always translate IDs to display names via `t()` from the `gamedata` namespace — never display raw IDs to users.

### D&D Game Data

`src/lib/dnd-helpers.ts` contains D&D 5.5e (2024) reference data (species, classes, skills, backgrounds, alignments, conditions) and utility functions (ability modifier calculation, proficiency bonus, spell slot tables). Species/class/background data uses ID-based keys that correspond to translation keys in `gamedata.json`. See `docs/dnd-2024.md` for the contributor data-shape reference.

`src/lib/sources/` implements the **Source → Grant → Resolver pipeline**:

- `classes.ts` / `subclasses.ts` / `species.ts` / `backgrounds.ts` / `feats.ts` — define `*Source` objects with per-level `Grant[]` arrays
- `index.ts` — `collectBundles(build)` assembles `GrantBundle[]` from all active sources for a character build
- `src/lib/resolver/` — `resolveCharacter(bundles, choices)` resolves bundles into a `ResolvedCharacter` (proficiencies, features, pending choices, etc.)
- All 12 classes have `ClassSource` entries and all 48 subclasses have populated (non-empty) `features` arrays — there are no empty `features: []` stubs. Coverage is **partial, not rules-as-written complete**: subclass feature levels follow each class's own 2024 PHB table (not a uniform progression), and every subclass now carries its milestone levels, though most non-SRD subclass text is written from memory and needs a PHB check. Every class grants ASIs at its SRD 5.2.1 levels (4/8/12/16, plus 6/14 for Fighter and 10 for Rogue) and an Epic Boon `feat-choice` (category `epicBoon`) at 19. The Hit Dice pool is computed as one die per class level from each class's level-1 `hit-die` grant. Several base-class features still sit at the wrong level or are missing (notably Fighter 11/13/17 and Rogue 11/14/15/18). Run `npm run coverage:matrix` to regenerate `docs/coverage-matrix.md` — the live per-entry status report (`src/lib/sources/coverage-matrix.ts`). Note: `complete` there means _structurally shaped correctly_, not _verified against the PHB_
- Subclass selection is uniformly at class level 3 for all 12 classes (array index 2 of `ClassSource.levels`), matching the 2024 PHB rule
- Weapon masteries are defined in `src/types/items.ts` as `WEAPON_MASTERIES` and granted via `weapon-mastery-choice` grants in `ClassSource.levels`; Barbarian, Fighter, Paladin, Ranger, and Rogue receive mastery choices at various levels

### Database Schema

`supabase/migrations/` defines tables: campaigns, characters, sessions, encounters, notes. Complex data (abilities, equipment, spells, combatants, loot) stored as JSONB columns. All tables cascade-delete from campaigns. Campaigns support soft-delete via `archived_at`. The DB has both `character_type` (source column) and `is_npc` (generated/computed column). Sessions store loot items as JSONB with add/delete/upsert support in `SessionDetail`.

### Styling

Three color themes (Default/gold, Sylvan/green, Arcane/purple) with light and dark mode. Theme is set via `data-theme` attribute on `<html>`, dark mode via `.dark` class. Theme state managed by `ThemeProvider` in `src/components/ThemeProvider.tsx`. CSS variables for each theme defined in `src/index.css`. Per-campaign theme overrides stored in the `campaigns.theme` DB column. Reusable Tailwind component classes: `.page-container`, `.page-title`, `.hover-lift`, `.grid-2`/`.grid-3`/`.grid-4`.

- Prefer `size-*` over `w-* h-*` for square elements (icons, avatars, etc.) to signal intent that width and height should stay equal.

### Testing

- **Framework**: Vitest with jsdom, globals enabled, `restoreMocks: true`
- **Test location**: Co-located with source files (`src/lib/foo.test.ts`, `src/hooks/useHook.test.ts`)
- **Test infrastructure**: `src/test/` — `setup.ts` (global setup), `wrapper.tsx` (`createWrapper()` for QueryClient), `mocks/supabase.ts` (Supabase mock), `hook-test-helpers.ts` (shared CRUD helpers)
- **Supabase mock**: `vi.mock('@/lib/supabase', () => import('@/test/mocks/supabase'))` — chainable builder; configure response via `mockQueryResult.data` / `mockQueryResult.error`
- **Hook tests**: Use `createWrapper()` from `src/test/wrapper.tsx` as the `renderHook` wrapper. Call `setupMockReset()` at the top of each describe block to reset mock state between tests.
- **Shared CRUD helpers** (`src/test/hook-test-helpers.ts`): `describeListQuery`, `describeSingleQuery`, `describeCreateMutation`, `describeUpdateMutation`, `describeDeleteMutation` — cover standard success/error/disabled cases. Write inline tests for behavior unique to a hook.
- **Lib function tests**: Co-locate test file; use `it.each` for pure input/output functions; mock `Math.random` via `vi.spyOn` for random-dependent functions.
- **Coverage**: v8 provider; includes `src/lib/**` and `src/hooks/**`; excludes `query-client.ts`, `i18n.ts`.

#### BDD (Cucumber)

Spec-first acceptance tests live in `features/`, run via `npm run test:bdd` (and `npm run test:bdd:future` for spec-ahead scenarios). The suite **drives** development — never edit `src/` or `supabase/migrations/` to force a scenario green; tag genuinely-missing functionality `@future` instead. Full guide — tag taxonomy, the two binding seams (resolver vs. render-app), and run-time gotchas — is in **`docs/bdd.md`**. The same specs export to a manual UAT checklist via `npm run uat:checklist` (see Commands).

## Environment Variables

Requires `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. Locally these are `http://127.0.0.1:43321` and the standard local publishable key (see `README.md`); auth is disabled in `supabase/config.toml`, so `supabase start` doesn't print keys. Unit and BDD tests supply placeholder values, so they run without it.

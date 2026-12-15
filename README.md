# D&D Campaign Manager

A free, open-source campaign manager for **D&D 5.5e (2024 Player's Handbook)**. It runs locally as a private, self-hosted app where you organize campaigns, build and level characters, log sessions, and keep DM notes.

> **Status:** early (v0.1). It's built for one DM on one machine. There's no authentication yet, and rules coverage is partial (see [Rules coverage](#rules-coverage)).

## Features

- **Campaigns**: run several campaigns, each with setting info, status, a dashboard, and an optional limit on which sourcebooks it allows. Archived campaigns are soft-deleted.
- **Character builder**: a 7-step flow (Basics → Abilities → Skills → Class Features → Proficiencies → Equipment → Backstory) with autosave. It covers 2024 species, backgrounds, origin feats, weapon masteries, and subclass choice at level 3.
- **Character sheets**: PCs and NPCs with ability scores, saves, skills, attacks, equipment, spellcasting, spell slots, hit dice, resource pools, conditions, heroic inspiration, exhaustion, and portraits. Each bonus shows where it comes from.
- **Leveling**: a level-up dialog walks you through levels 1–20, including ASIs or feats, subclass features, and any choices still pending.
- **PDF export**: fills a character's data into a printable PDF sheet.
- **Session log**: session summaries, XP awards, loot tracking, and the encounters linked to each session.
- **DM notes**: notes by category (lore, NPC, location, quest, item, general), with tags and pinning.
- **Themes**: Default (gold), Sylvan (green), and Arcane (purple), each in light and dark mode, with per-campaign overrides.
- **Backup**: export selected campaigns as a restorable SQL file.
- **i18n-ready**: every UI string goes through react-i18next.

## Prerequisites

- [Node.js](https://nodejs.org/) 24 (pinned in `.nvmrc`; with nvm, run `nvm use`)
- [Docker](https://www.docker.com/), which the local Supabase stack runs in

You don't need to install the Supabase CLI globally. It's a dev dependency, so always run it as `npx supabase`.

On Windows, run everything from WSL2. [SETUP.md](SETUP.md) has WSL2-specific notes.

## Quick start

```bash
# 1. Clone and install
git clone https://github.com/drovani/dnd-maintainer.git
cd dnd-maintainer
npm install

# 2. Configure environment
cat > .env.local <<'EOF'
VITE_SUPABASE_URL=http://127.0.0.1:43321
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH
EOF

# 3. Start Supabase, regenerate DB types, and launch the dev server
npm run start
```

Open <http://localhost:5173>.

The first `npm run start` pulls Docker images, which can take a few minutes. Starting Supabase applies all migrations automatically.

**About the key:** that publishable key is the standard one every local Supabase install uses, so it isn't a secret. Auth is disabled in `supabase/config.toml`, so `supabase start` won't print any keys. The app refuses to start if either variable is missing. `.env.local` is gitignored.

### Sample data (optional)

```bash
npx supabase db reset
```

This drops and recreates the local database, re-runs the migrations, and loads `supabase/seed.sql`, a sample campaign with characters. **It deletes everything already in the local database.**

### Day-to-day

| Task                      | Command                                  |
| ------------------------- | ---------------------------------------- |
| Start everything          | `npm run start`                          |
| Stop Supabase             | `npm run stop`                           |
| Browse the DB (Studio)    | <http://127.0.0.1:43310>                 |
| Connect with `psql`       | `psql -h 127.0.0.1 -p 43322 -U postgres` |
| Reset the DB from scratch | `npm run supabase:reset` (no seed data)  |

All local Supabase ports use 433xx instead of the default 543xx, because Windows can reserve blocks of ports from 49152 up, which stops Docker from exposing them under WSL2.

## Scripts

| Command                   | Description                                                 |
| ------------------------- | ----------------------------------------------------------- |
| `npm run start`           | Start Supabase, regenerate types, and launch Vite           |
| `npm run stop`            | Stop the local Supabase instance                            |
| `npm run dev`             | Start the Vite dev server only (port 5173)                  |
| `npm run build`           | Typecheck and build for production                          |
| `npm run preview`         | Preview the production build                                |
| `npm run typecheck`       | TypeScript type checking only                               |
| `npm run lint`            | ESLint (`--max-warnings 0`)                                 |
| `npm run format`          | Format everything with Prettier                             |
| `npm run format:check`    | Check formatting (CI)                                       |
| `npm run test`            | Vitest unit and hook tests                                  |
| `npm run test:watch`      | Vitest in watch mode                                        |
| `npm run test:coverage`   | Unit tests with a v8 coverage report                        |
| `npm run test:bdd`        | Cucumber BDD acceptance suite (expected to pass)            |
| `npm run test:bdd:future` | Spec-ahead `@future` scenarios (expected to fail)           |
| `npm run supabase:types`  | Regenerate `src/types/supabase.ts` from the local schema    |
| `npm run supabase:reset`  | Restart Supabase with a fresh database and regenerate types |
| `npm run coverage:matrix` | Regenerate `docs/coverage-matrix.md` (rules-data coverage)  |
| `npm run uat:checklist`   | Generate a manual UAT checklist from the BDD specs          |

## Development

### Tech stack

React 19 + TypeScript (strict) · Vite 8 · React Router v7 · TanStack Query v5 · Supabase (local Postgres) · Tailwind CSS v4 with shadcn/ui · Zod 4 · react-i18next · pdf-lib · Vitest 4 + Testing Library · Cucumber.js

### Project structure

```
src/
  @types/           # Module augmentations (typed i18next resources)
  components/       # Layout, Sidebar, theming
    character-builder/  # Builder step components
    character-sheet/    # Sheet panels, level-up dialog, pickers
    ui/                 # shadcn/ui primitives and custom inputs
  hooks/            # React Query hooks (queries and mutations per entity)
  lib/
    sources/        # Rules data: classes, subclasses, species, backgrounds, feats
    resolver/       # Turns source grants into a resolved character
  locales/en/       # common.json (UI) and gamedata.json (rules names)
  pages/            # Route-level pages
  test/             # Vitest setup, Supabase mock, shared hook-test helpers
  types/            # Domain types and generated Supabase types
features/           # Cucumber BDD specs and step definitions
supabase/
  migrations/       # Database schema
  seed.sql          # Sample data
docs/               # Contributor docs (see below)
```

### How character rules work

Character rules use a **Source → Grant → Resolver** pipeline. Each class, subclass, species, background, and feat is a `*Source` in `src/lib/sources/` that lists the grants it gives at each level (proficiencies, features, choices, spellcasting, and so on). `collectBundles(build)` gathers the grants from a character's active sources, and `resolveCharacter()` in `src/lib/resolver/` turns them into a resolved character: final stats, features, and the choices the player still has to make. [docs/dnd-2024.md](docs/dnd-2024.md) describes the data shapes.

### Conventions

- Use `@/` imports (`@/` maps to `src/`).
- Put every user-facing string in a translation key. ESLint fails on hardcoded text.
- Store species, classes, backgrounds, skills, and similar values as lowercase IDs, and translate them for display with the `gamedata` namespace.
- After changing a migration, run `npm run supabase:types` before `npm run typecheck`.
- Co-locate tests with their source (`foo.ts` → `foo.test.ts`).
- Don't change app code just to make a BDD scenario pass. Tag missing functionality `@future` instead. [docs/bdd.md](docs/bdd.md) explains the workflow.

CI (`.github/workflows/ci.yml`) runs typecheck, lint, format check, unit tests, and the BDD suite on every push.

[CLAUDE.md](CLAUDE.md) has the full architecture notes.

### Docs

| File                                               | What it covers                                       |
| -------------------------------------------------- | ---------------------------------------------------- |
| [SETUP.md](SETUP.md)                               | Detailed setup, including WSL2 notes                 |
| [docs/dnd-2024.md](docs/dnd-2024.md)               | Rules-data shapes for contributors                   |
| [docs/bdd.md](docs/bdd.md)                         | BDD suite: tags, bindings, gotchas                   |
| [docs/coverage-matrix.md](docs/coverage-matrix.md) | Generated per-class and per-subclass coverage report |
| [docs/mvp-audit.md](docs/mvp-audit.md)             | Gap audit of the create → level → sheet loop         |

## Rules coverage

All 12 classes and 48 subclasses are defined, but they don't yet match the full 2024 PHB:

- Most subclasses are missing their higher-level features. Only the three Fighter subclasses cover every milestone.
- Some class tables are incomplete past level 10, such as missing ASIs for Fighter and Rogue.
- Spellcasting is the largest gap. Spell selection and rendering are incomplete for several caster classes.
- Multiclassing isn't supported in the builder or the level-up flow.

In [docs/coverage-matrix.md](docs/coverage-matrix.md), "complete" means an entry has the right structure. It doesn't mean anyone has checked it against the book. Corrections that cite the PHB are welcome.

## Acceptance testing (UAT checklist)

The Cucumber specs under `features/` double as a manual user-acceptance script. `npm run uat:checklist` writes one row per scenario, so a tester can tick each behavior off by hand.

| Command                                  | Output                   | Use for                                       |
| ---------------------------------------- | ------------------------ | --------------------------------------------- |
| `npm run uat:checklist`                  | `docs/uat-checklist.csv` | A spreadsheet with blank Result/Notes columns |
| `npm run uat:checklist -- --format md`   | `docs/uat-checklist.md`  | A printable list with `[ ]` checkboxes        |
| `npm run uat:checklist -- --format both` | Both files               | —                                             |

The scenario's tags set its status:

- **Ready**: should work today.
- **Future**: tagged `@future`, not built yet.
- **Draft**: tagged `@draft`, steps not implemented yet.

Scenario Outlines expand to one row per Examples entry. Don't edit the generated files. Re-run the script when the specs change.

## Backup and restore

On the **Export Data** page in the sidebar, pick one or more campaigns and download their data (characters, sessions, encounters, and notes) as a timestamped file such as `seed-2026-03-13T12-00-00.sql`. The file is a single transaction of `INSERT ... ON CONFLICT DO NOTHING` statements, so you can safely run it against an existing database.

To restore it into your local instance:

```bash
psql -h 127.0.0.1 -p 43322 -U postgres -d postgres -f seed-<timestamp>.sql
```

The local database password is `postgres`.

## Data privacy

Your data stays on your machine. Supabase runs in Docker on your computer, and the app sends nothing to outside servers.

The app has no authentication: Row Level Security is on, but no policies are defined. Don't expose it to a network you don't trust.

## License

This project doesn't have a license yet. If you'd like to use it or contribute, please open an issue.

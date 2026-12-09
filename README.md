# D&D Campaign Manager

A free, open-source campaign management tool for D&D 5.5e (2024 Player's Handbook). Run it locally as a private, self-hosted app to organize your campaigns, characters, sessions, and DM notes.

## Features

- **Campaign Management** — Create and manage multiple campaigns with setting info, status tracking, and a dashboard overview
- **Character Builder** — 7-step flow (Basics → Abilities → Skills → Class Features → Proficiencies → Equipment → Backstory) with autosave; implements 2024 species, backgrounds, feat catalog, weapon masteries, and subclass selection at level 3
- **Character Sheets** — Build and track PCs and NPCs with full 5.5e stats: ability scores, skills, equipment, spells, heroic inspiration, exhaustion, and weapon mastery display
- **Session Log** — Record session summaries, XP awards, loot tracking, and link encounters to sessions
- **Encounter Tracker** — Plan encounters with combatant lists and status tracking
- **DM Notes** — Organize notes by category (plot, NPC, location, loot, rules) with tagging and pinning
- **Theme System** — Three color themes (Default/gold, Sylvan/green, Arcane/purple) with light and dark mode; per-campaign overrides
- **Data Export** — Select campaigns and download all associated data as a restorable SQL backup
- **Internationalization** — All UI text externalized via react-i18next, ready for localization

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Supabase CLI](https://supabase.com/docs/guides/cli) (for local database)
- [Docker](https://www.docker.com/) (required by Supabase CLI)

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/drovani/dnd-maintainer dnd-maintainer
cd dnd-maintainer
npm install
```

### 2. Start the local Supabase database

```bash
npx supabase start
```

This spins up a local Postgres instance with the Supabase stack via Docker. On first run it will pull the required images.

Once started, note the `Project URL` from the output. Auth is disabled in `supabase/config.toml`, so the CLI won't print API keys. Use the standard local publishable key shown below.

### 3. Apply database migrations

```bash
npx supabase migration up
```

This creates the campaigns, characters, sessions, encounters, and notes tables.

### 4. Configure environment variables

Create `.env.local` with:

```env
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH
```

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Scripts

| Command                 | Description                                        |
| ----------------------- | -------------------------------------------------- |
| `npm run start`         | Start Supabase, regenerate types, and launch Vite  |
| `npm run stop`          | Stop the local Supabase instance                   |
| `npm run dev`           | Start Vite dev server                              |
| `npm run build`         | Typecheck and build for production                 |
| `npm run preview`       | Preview the production build                       |
| `npm run typecheck`     | Run TypeScript type checking                       |
| `npm run lint`          | Lint with ESLint (`--max-warnings 0`)              |
| `npm run test`          | Run unit tests                                     |
| `npm run test:watch`    | Run tests in watch mode                            |
| `npm run test:coverage` | Run tests with coverage report                     |
| `npm run uat:checklist` | Generate a manual UAT checklist from the BDD specs |

## Acceptance Testing (UAT Checklist)

The Cucumber BDD specs under `features/` double as a manual user-acceptance-testing
script. `npm run uat:checklist` parses every `.feature` file and writes one row per
scenario so a human tester can tick each behavior off by hand.

| Command                                  | Output                   | Use for                                                      |
| ---------------------------------------- | ------------------------ | ------------------------------------------------------------ |
| `npm run uat:checklist`                  | `docs/uat-checklist.csv` | Open in Excel / Google Sheets (blank Result + Notes columns) |
| `npm run uat:checklist -- --format md`   | `docs/uat-checklist.md`  | Printable list with `[ ]` checkboxes                         |
| `npm run uat:checklist -- --format both` | both files               | —                                                            |

Each scenario is labeled with a **status** derived from its tags (see `docs/bdd.md`):

- **Ready** — the app is expected to support this today; validate it now.
- **Future** — `@future` spec-ahead work order; not built yet, expect it to fail or skip.
- **Draft** — `@draft`; steps not yet implemented.

Scenario Outlines are expanded into one row per Examples table entry, with placeholders
substituted, so every concrete case is listed. Re-run the script to refresh after the
specs change — don't hand-edit the generated files.

## Tech Stack

- **React 19** + TypeScript (strict mode)
- **Vite 7** for dev server and builds
- **Supabase** (local Postgres) for data storage
- **TanStack React Query v5** for server state
- **React Router v7** for client-side routing
- **Tailwind CSS v4** with CSS-first config
- **Sonner** for toast notifications
- **react-i18next** for internationalization
- **ESLint 9** flat config with `eslint-plugin-i18next`
- **Vitest 4** with jsdom and `@testing-library/react` for unit and hook tests
- **Lucide React** for icons

## Project Structure

```
src/
  @types/         # Module augmentations (i18next typed resources)
  components/     # Layout and reusable UI components
  hooks/          # React Query hooks for each entity
  lib/            # Supabase client, query client, i18n config, D&D 5e helpers
  locales/en/     # Translation files (common.json, gamedata.json)
  pages/          # Route-level page components
  test/           # Test setup, mocks, wrapper, and shared hook-test helpers
  types/          # TypeScript interfaces for all domain models
supabase/
  migrations/     # SQL migration files for the database schema
```

## Data Privacy

All data stays on your machine. The local Supabase instance runs entirely in Docker on your host — nothing is sent to external servers.

## Backup & Restore

The **Export Data** page (accessible from the sidebar) lets you select one or more campaigns and download all associated data (characters, sessions, encounters, and notes) as a `seed.sql` file. The downloaded filename includes a timestamp (e.g., `seed-2026-03-13T12-00-00.sql`). The file uses `INSERT ... ON CONFLICT DO NOTHING` statements wrapped in a transaction, so it is safe to run against an existing database.

To restore a backup into your local Supabase instance:

```bash
psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -f seed.sql
```

## License

This project is not yet licensed. If you'd like to use or contribute, please open an issue.

# D&D Keeper - Setup Guide

## Prerequisites

- Docker Desktop (running, with WSL2 integration enabled)
- WSL2/Ubuntu
- Node.js 24 (see `.nvmrc`; with nvm, run `nvm use` in the project folder)
- GitHub CLI (`gh`), authenticated with `gh auth login`

The Supabase CLI is a pinned dev dependency, so you don't need to install it globally. Always run it via `npx supabase`.

## Quick Start

All commands run from **WSL2/Ubuntu**.

### 1. Clone the repository

```bash
gh repo clone drovani/dnd-maintainer
cd dnd-maintainer
```

### 2. Install Node dependencies

```bash
npm install
```

### 3. Start Supabase (local)

```bash
npx supabase start
```

This pulls Docker images on first run (may take a few minutes) and applies all migrations. Auth is disabled in `supabase/config.toml`, so the output lists the Project URL but no API keys. That's expected.

### 4. Configure environment variables

Create `.env.local` in the project root:

```bash
cat > .env.local <<'EOF'
VITE_SUPABASE_URL=http://127.0.0.1:43321
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH
EOF
```

The URL is the `Project URL` from `npx supabase start`. The key is the standard local publishable key every local Supabase install uses. It isn't a secret, and with auth disabled any non-empty value works, but the app refuses to start if either variable is missing. `.env.local` is gitignored.

### 5. Seed sample data (optional)

```bash
npx supabase db reset
```

This drops and recreates the database, applies all migrations, and runs `supabase/seed.sql` (sample "Lost Mines of Phandelver" campaign with characters).

### 6. Start the dev server

```bash
npm run dev
```

Open **http://localhost:5173** in your browser.

After the first setup, `npm run start` does steps 3 and 6 in one go (and regenerates `src/types/supabase.ts`).

## Supabase Studio

Access the local Supabase Studio at **http://127.0.0.1:43310** to browse tables, run SQL, and manage data directly. (All local Supabase ports use 433xx instead of the default 543xx, because Windows can reserve blocks of ports from 49152 up, which stops Docker from exposing them under WSL2.)

## Project Structure

```
dnd-maintainer/
  src/
    components/       # Shared UI components
      ui/             # Button, Card, Input, Modal, etc.
      Layout.tsx      # App shell with sidebar
      Sidebar.tsx     # Navigation sidebar
    hooks/            # TanStack Query data hooks
    lib/              # Supabase client, query client, D&D helpers
    pages/            # Route pages
    types/            # TypeScript type definitions
  supabase/
    config.toml       # Local Supabase configuration
    migrations/       # Database schema migrations
    seed.sql          # Sample data
```

## Useful Commands

```bash
npx supabase status          # Check running services
npx supabase stop            # Stop all containers
npx supabase db reset        # Reset DB + re-seed
npx supabase migration new   # Create a new migration
npm run build                # Production build
```

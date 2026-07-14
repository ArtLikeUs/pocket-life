# Grant Street Basketball League

League management and **live stat-keeping** for the Grant Street Basketball League.
Mobile-first, event-sourced, and built so every statistic — box scores, standings,
league leaders, advanced analytics — is derived from a single immutable play-by-play log.

## Features

**Phase 1 — foundation**
- Email/password auth with **admin** and **viewer** roles (Supabase Auth + RLS).
- Admin CRUD for **teams** (logo, colors, coach), **players** (jersey, photo, ≤12/team),
  and the **schedule**. Image uploads to Supabase Storage.
- Viewer read views: teams + rosters, player profiles with season averages, schedule
  (upcoming + results), standings, and a sortable league-leaders board.

**Live-game core**
- **Pre-game setup:** mark players active/inactive, choose starters, tip off (locks the roster).
- **Live interface:** mobile-first, large touch targets, every player always visible.
  Possession-based stat entry (Made 2 / Missed 3 / Rebound / Assist / …) — each tap writes
  **one event**; points/FG/3P/FT update automatically.
- **Undo/redo operate on events**, not raw totals. Quarter tracking (Q1–Q4, OT1–OT2).
  Minutes are entered manually. Live play-by-play feed via Supabase Realtime.
- **Box score** generated from events: line score, per-player lines, team totals, shooting
  %, eFG%/TS%. Completed games can be reopened and edited — every number recomputes.

## Tech stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · Supabase (Auth, Postgres,
Storage, Realtime) · TanStack Query/Table · Zod · Vitest.

## Getting started

### 1. Install
```bash
npm install
```

### 2. Environment
Copy `.env.example` to `.env.local` and fill in your Supabase values:
```bash
cp .env.example .env.local
```
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` — from Supabase → Settings → API.
- `SUPABASE_SERVICE_ROLE_KEY` — server-only secret (never commit).

### 3. Database
Apply the migrations in `supabase/migrations/` (in order) using the Supabase SQL editor
or the CLI:
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```
This creates all tables, RLS policies, storage buckets, and the derived-stat views.

### 4. Admin user + seed
1. In Supabase → Authentication → Users, create your admin user (e.g. your email).
   Turn off "Confirm email" during setup for convenience.
2. Run `supabase/seed.sql` (SQL editor). It creates the league row and promotes that
   email to `role = admin`.

### 5. Run
```bash
npm run dev
```
Open http://localhost:3000 and sign in.

## Scripts
- `npm run dev` — dev server
- `npm run build` / `npm start` — production build / serve
- `npm test` — Vitest (stat engine + more)
- `npm run lint` — ESLint

## Architecture

**Single source of truth = `game_events`.** Each recorded action is one immutable row.
Season totals, standings, and leaders are Postgres **views** over those events, so editing
or deleting an event automatically corrects everything downstream.

- `lib/stats/engine.ts` — pure, unit-tested derivation (event → deltas, aggregation,
  undo/redo by sequence, eFG%/TS% and other advanced metrics). The same engine powers the
  live UI and the box score, guaranteeing the numbers always agree.
- `lib/supabase/` — `@supabase/ssr` clients (server, browser, middleware) + route protection.
- `supabase/migrations/` — schema, RLS, storage, and derived views.

```
app/(app)/                 authenticated shell (dashboard, teams, players, schedule, …)
app/(app)/admin/           admin-only CRUD
app/(app)/games/[id]/      setup · live · box-score
lib/stats/                 the statistics engine (+ tests)
lib/db/                    typed query helpers
components/                reusable UI
```

## Deployment
Deploys cleanly to Vercel. Set the same environment variables in the project settings.

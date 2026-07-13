# Plan: Men's Basketball League Management System — Phase 1 + Live-Game Core

## Context

The user provided a complete PRD (`Basketball_App.pdf`) for a production-ready web app to
manage a men's basketball league. The headline requirement is a **fast, mobile-first live
stat-keeping interface** that feels like professional scorekeeping software, backed by an
**event-sourced statistics engine**: every in-game action is stored as an immutable event, and
all totals / averages / standings / leaders / advanced analytics are *derived* from those events
so that editing or deleting any event automatically recalculates everything downstream.

The current repository (`pocket-life`) is an unrelated vanilla-JS life-simulation game with
nothing reusable for this stack. Per the user's answers, the basketball app will be a **new repo**
built with the **PRD's stack (Next.js + Supabase)** — the recommended choice because Supabase
directly satisfies auth-roles, a normalized Postgres schema, file storage, and realtime updates,
which are otherwise the majority of the build.

This plan covers **Phase 1 (foundation)** and the **Live-Game core** (the PRD's highest-priority
feature, part of Phase 2) in full detail. Later phases (standings/leaders/dashboard, advanced
analytics/export/polish) are outlined at the end.

## Tech Stack (recommended)

Following the PRD, with my supporting-library defaults called out:

- **Next.js (App Router) + React + TypeScript** — server components for read-heavy pages, client
  components for the interactive live interface.
- **Tailwind CSS** — dark-mode-first, mobile-first design tokens.
- **Supabase** — Auth (email/password), Postgres (normalized schema), Storage (photos/logos),
  Realtime (live event feed / future spectators). Row Level Security enforces admin vs. viewer.
- **Supporting defaults (my picks):**
  - `@supabase/ssr` for cookie-based auth in the App Router (server + client + middleware).
  - **TanStack Query** for client-side cache/invalidation of stat data (keeps live UI snappy;
    optimistic updates for stat buttons).
  - **Zod** for schema validation shared between forms and server actions.
  - **react-hook-form** for admin CRUD forms (teams, players, schedule).
  - **TanStack Table** for box scores / standings / leaderboards (sortable).
  - **Vitest + Testing Library** for the stat-recalculation engine (highest test priority) and
    component tests; **Playwright** for the live-game happy path.

## Repository & Scaffolding

New repo (created via GitHub at implementation time). Proposed structure:

```
/app
  /(auth)/login
  /(dashboard)/                 # viewer + admin read views
    dashboard/ standings/ leaders/ teams/ players/ schedule/
    games/[gameId]/box-score/
  /(admin)/                     # admin-only mutations
    teams/ players/ schedule/
    games/[gameId]/setup/       # pre-game roster/starters workflow
    games/[gameId]/live/        # LIVE GAME INTERFACE (top priority)
  /api/ or server actions
/lib
  supabase/          # server/client/middleware clients (@supabase/ssr)
  stats/             # event -> stats derivation engine (pure, unit-tested)
  db/                # typed query helpers
/components          # reusable UI (StatButton, PlayerTile, EventFeed, ScoreBar...)
/supabase
  /migrations        # SQL schema, RLS policies, views
  seed.sql
```

## Data Model (single source of truth = events)

Normalized Postgres tables (PRD "Database" section). Core principle: **`game_events` is
authoritative**; season totals are derived, not stored redundantly.

- `profiles` (extends `auth.users`) — `id`, `role` (`admin` | `viewer`), `display_name`.
- `leagues` — one league now; FK everywhere to allow multiple leagues later.
- `teams` — `name`, `logo_url`, `primary_color`, `secondary_color`, `coach`, `league_id`.
- `players` — `name`, `jersey_number`, `team_id`, `position?`, `height?`, `weight?`, `photo_url?`.
- `games` — `home_team_id`, `away_team_id`, `date`, `time`, `location`, `status`
  (`scheduled` | `live` | `final`), `league_id`.
- `game_rosters` — per-game active/inactive flag per player (drives Games-Played automatically).
- `game_lineups` — starting five per team per game.
- `game_events` — **the event log.** Columns: `id`, `game_id`, `team_id`, `player_id`,
  `event_type` (made2/missed2/made3/missed3/madeFT/missedFT/rebound/assist/steal/block/turnover/foul),
  `point_value`, `period` (Q1–Q4/HALF/OT1/OT2), `game_clock?`, `created_by`, `created_at`,
  `sequence` (monotonic per game, for undo/redo + ordering).
- `player_minutes` — manually entered minutes per player per game (NOT auto-calculated, per PRD).

Derived data via **Postgres views / materialized views** (PRD explicitly allows this instead of
manual syncing): `player_game_stats`, `team_game_stats`, `player_season_totals`,
`team_season_totals`, `standings`, `league_leaders`. Advanced metrics (FG%, 3P%, FT%, eFG%, TS%,
usage, PER, +/-) computed in SQL views or the `/lib/stats` engine using accepted formulas.

Foreign keys + cascade rules maintained throughout; `game_events` deletes/edits trigger view
refresh (or are computed on read for correctness-first, materialized later if perf demands).

## Security / RLS

- All league data requires an authenticated session (PRD).
- **Viewer**: `SELECT` on schedules, standings, stats, leaders, completed box scores.
- **Admin**: full CRUD on teams/players/schedule/games/events + Storage upload for photos/logos.
- RLS policies keyed on `profiles.role`; Storage bucket policies restrict writes to admins.

## Phase 1 — Foundation (fully functional before moving on)

1. **Scaffold** Next.js + TS + Tailwind; configure `@supabase/ssr` clients + auth middleware.
2. **Auth**: login page, session middleware, role gating (admin routes vs. viewer routes), a
   `useRole`/server helper. Seed one admin.
3. **Database**: write `/supabase/migrations` for all tables above + RLS + Storage buckets
   (`player-photos`, `team-logos`); generate TypeScript types from the schema.
4. **Team management** (admin): CRUD, logo upload, primary/secondary colors, coach, roster (≤12).
5. **Player management** (admin): CRUD, jersey number, team, optional position/height/weight/photo
   upload (≤12 per team).
6. **Schedule** (admin): create/edit/delete games (home/away/date/time/location/status).
7. **Basic UI shell**: dark-mode, mobile-first nav, viewer read views for teams/players/schedule.

**Exit criteria:** an admin can sign in, build the full league (12 teams × 12 players), upload
assets, and publish a schedule; a viewer can browse it. No placeholders.

## Live-Game Core (highest priority)

### Game Setup Workflow (`/games/[gameId]/setup`)
Pre-game screen: select home/away, view both rosters, mark each player Active/Inactive, pick the
starting five per team, confirm setup before tipoff. On confirm → `game.status = live` and the
per-game roster locks (editable only by explicit admin action). Active flag drives Games-Played.

### Live Interface (`/games/[gameId]/live`) — the centerpiece
Non-negotiables from PRD: mobile-first, extremely fast, large touch targets, minimal taps,
responsive on tablet/desktop, **speed over appearance**.

- **Persistent display:** current score, current quarter, both team names, full rosters (every
  player always visible), live event feed.
- **Player selection:** tapping a player instantly opens a quick stat panel (no nested menus).
- **Possession-based stat entry:** buttons = basketball actions, not raw stats —
  Made 2 / Missed 2 / Made 3 / Missed 3 / Made FT / Missed FT / Rebound / Assist / Steal / Block /
  Turnover / Personal Foul. Each tap writes **one `game_events` row**; derived stats update
  automatically (e.g. Made 3 → Points, FGM, FGA, 3PM, 3PA).
- **Undo / Redo operate on events** (append/soft-remove by `sequence`), not on raw totals.
- **Quarter tracking:** Q1/Q2/Halftime/Q3/Q4/OT1/OT2; stats stored per period.
- **Minutes:** entered manually, editable anytime — never auto-calculated.
- **Live event feed:** every recorded action in reverse-chronological order, appearing
  immediately (Supabase Realtime subscription on `game_events` for this game).

### Stat Engine (`/lib/stats`) — most-tested code
Pure functions: `event -> stat deltas`, `events[] -> player/team game stats`, advanced-metric
formulas. This is where correctness lives; unit tests cover every event type and the
"edit/delete recalculates everything" guarantee. Editing a completed game reuses the exact same
derivation path so player totals, team totals, per-game averages, standings, leaders, and
advanced analytics all stay consistent.

### Box Score (`/games/[gameId]/box-score`)
Generated per game from events: final score, quarter scores, player stat lines, team totals,
shooting %, advanced stats. Completed games remain editable forever (re-enter live interface or an
event editor); any change recalculates downstream via the same engine.

## Later Phases (outline only)

- **Phase 3:** Standings (W/L, win%, PF/PA, differential, streak, auto-sort), season + team stats,
  league leaders (sortable by totals / per-game / advanced), dashboard (standings, upcoming, recent
  results, leaders, MVP race, news placeholder), search (players/teams/games).
- **Phase 4:** Advanced analytics surfacing, CSV/Excel export (admin), UI polish, performance
  optimization (materialized views + caching if needed), testing, deployment.
- **Future-proofing baked into schema now:** `league_id` FKs (multi-league), event-sourced design
  (season history, career stats, stat corrections, game logs), realtime (spectators), public
  read views (public site / API later).

## Verification

- **Stat engine:** `vitest` unit tests — every event type produces correct deltas; deleting/editing
  an event recalculates player + team + advanced stats; box-score totals equal event aggregation.
- **RLS:** integration test that a viewer session is blocked from mutations and admin is allowed.
- **Live flow (Playwright):** setup → go live → record a scripted sequence of events → assert score,
  event feed order, box score, and undo/redo behavior end-to-end.
- **Realtime:** open live page in two clients; an event recorded in one appears immediately in the
  other's feed.
- **Manual smoke:** `npm run dev` against a local Supabase; sign in as admin, build a team+players,
  schedule and score a game on a phone-sized viewport; confirm large touch targets and minimal taps.

## Open Items to Resolve at Implementation Time

- Create the new GitHub repo (name TBD, e.g. `hoops-league`) — can be done via GitHub MCP or by the
  user; then scaffold there rather than in `pocket-life`.
- Confirm Supabase project/hosting (cloud project vs. local `supabase` CLI for dev) and deployment
  target (Vercel is the natural fit for Next.js) before Phase 4.

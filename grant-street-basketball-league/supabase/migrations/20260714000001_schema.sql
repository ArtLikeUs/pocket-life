-- Grant Street Basketball League — core schema
-- Single source of truth: game_events. Season/standings/leaders are DERIVED (see views).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role   as enum ('admin', 'viewer');
create type public.game_status as enum ('scheduled', 'live', 'final');
create type public.game_period as enum ('Q1', 'Q2', 'Q3', 'Q4', 'OT1', 'OT2');
create type public.event_type  as enum (
  'made_2', 'missed_2', 'made_3', 'missed_3', 'made_ft', 'missed_ft',
  'rebound', 'assist', 'steal', 'block', 'turnover', 'foul'
);

-- ---------------------------------------------------------------------------
-- Profiles (extends auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  role         public.user_role not null default 'viewer',
  display_name text,
  created_at   timestamptz not null default now()
);

-- Auto-create a profile row for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', new.email))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Admin check helper (used throughout RLS).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Leagues (single league today; FK everywhere for future multi-league)
-- ---------------------------------------------------------------------------
create table public.leagues (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  season     text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Teams
-- ---------------------------------------------------------------------------
create table public.teams (
  id              uuid primary key default gen_random_uuid(),
  league_id       uuid not null references public.leagues (id) on delete cascade,
  name            text not null,
  logo_url        text,
  primary_color   text not null default '#ff7a1a',
  secondary_color text not null default '#14181d',
  coach           text,
  created_at      timestamptz not null default now(),
  unique (league_id, name)
);

-- ---------------------------------------------------------------------------
-- Players (max 12 per team enforced in app + trigger below)
-- ---------------------------------------------------------------------------
create table public.players (
  id            uuid primary key default gen_random_uuid(),
  team_id       uuid not null references public.teams (id) on delete cascade,
  name          text not null,
  jersey_number smallint not null,
  position      text,
  height        text,
  weight        text,
  photo_url     text,
  created_at    timestamptz not null default now(),
  unique (team_id, jersey_number)
);

create or replace function public.enforce_roster_limit()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.players where team_id = new.team_id) >= 12 then
    raise exception 'Roster limit reached: a team may have at most 12 players';
  end if;
  return new;
end;
$$;

create trigger players_roster_limit
  before insert on public.players
  for each row execute function public.enforce_roster_limit();

-- ---------------------------------------------------------------------------
-- Games / Schedule
-- ---------------------------------------------------------------------------
create table public.games (
  id           uuid primary key default gen_random_uuid(),
  league_id    uuid not null references public.leagues (id) on delete cascade,
  home_team_id uuid not null references public.teams (id) on delete restrict,
  away_team_id uuid not null references public.teams (id) on delete restrict,
  game_date    date not null,
  game_time    time,
  location     text,
  status       public.game_status not null default 'scheduled',
  created_at   timestamptz not null default now(),
  check (home_team_id <> away_team_id)
);
create index games_league_date_idx on public.games (league_id, game_date);

-- Per-game roster: who dressed, who is inactive, who started.
-- (Merges the plan's "active rosters" + "starting lineups" into one normalized row.)
create table public.game_rosters (
  game_id    uuid not null references public.games (id) on delete cascade,
  player_id  uuid not null references public.players (id) on delete cascade,
  team_id    uuid not null references public.teams (id) on delete cascade,
  is_active  boolean not null default true,
  is_starter boolean not null default false,
  primary key (game_id, player_id)
);
create index game_rosters_game_idx on public.game_rosters (game_id);

-- ---------------------------------------------------------------------------
-- Game events — THE authoritative log for all statistics.
-- ---------------------------------------------------------------------------
create table public.game_events (
  id          uuid primary key default gen_random_uuid(),
  game_id     uuid not null references public.games (id) on delete cascade,
  team_id     uuid not null references public.teams (id) on delete cascade,
  player_id   uuid not null references public.players (id) on delete cascade,
  event_type  public.event_type not null,
  point_value smallint not null default 0,
  period      public.game_period not null,
  game_clock  text,                       -- optional MM:SS, purely informational
  seq         integer not null,           -- per-game monotonic order (undo/redo)
  voided      boolean not null default false, -- soft-remove for undo/redo
  created_by  uuid references public.profiles (id),
  created_at  timestamptz not null default now()
);
create index game_events_game_seq_idx on public.game_events (game_id, seq);
create index game_events_player_idx   on public.game_events (player_id) where voided = false;

-- Derive point_value from event_type so scoring can never drift.
create or replace function public.set_event_point_value()
returns trigger
language plpgsql
as $$
begin
  new.point_value := case new.event_type
    when 'made_2'  then 2
    when 'made_3'  then 3
    when 'made_ft' then 1
    else 0
  end;
  return new;
end;
$$;

create trigger game_events_point_value
  before insert or update of event_type on public.game_events
  for each row execute function public.set_event_point_value();

-- Assign the next per-game sequence number on insert.
create or replace function public.set_event_seq()
returns trigger
language plpgsql
as $$
begin
  if new.seq is null or new.seq = 0 then
    select coalesce(max(seq), 0) + 1 into new.seq
    from public.game_events where game_id = new.game_id;
  end if;
  return new;
end;
$$;

create trigger game_events_seq
  before insert on public.game_events
  for each row execute function public.set_event_seq();

-- ---------------------------------------------------------------------------
-- Minutes played — entered manually per PRD (never auto-calculated).
-- ---------------------------------------------------------------------------
create table public.player_minutes (
  game_id   uuid not null references public.games (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  minutes   numeric(4,1) not null default 0,
  primary key (game_id, player_id)
);

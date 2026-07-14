-- Row Level Security: authenticated users can READ league data;
-- only admins can WRITE. profiles are self-readable (+ admins read all).

alter table public.profiles       enable row level security;
alter table public.leagues        enable row level security;
alter table public.teams          enable row level security;
alter table public.players        enable row level security;
alter table public.games          enable row level security;
alter table public.game_rosters   enable row level security;
alter table public.game_events    enable row level security;
alter table public.player_minutes enable row level security;

-- Profiles --------------------------------------------------------------------
create policy "profiles: self or admin can read"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

create policy "profiles: user updates own display_name"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles: admin manages all"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- Generic read-for-authenticated + write-for-admin on league data -------------
do $$
declare t text;
begin
  foreach t in array array[
    'leagues','teams','players','games','game_rosters','game_events','player_minutes'
  ] loop
    execute format(
      'create policy %I on public.%I for select using (auth.role() = ''authenticated'');',
      t || '_read', t);
    execute format(
      'create policy %I on public.%I for all using (public.is_admin()) with check (public.is_admin());',
      t || '_admin_write', t);
  end loop;
end $$;

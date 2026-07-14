-- Derived statistics. Everything below is computed from game_events (+ rosters,
-- minutes). Editing/deleting an event automatically changes every view.
-- security_invoker = on so views honor the querying user's RLS.

-- Per-player, per-game stat line ---------------------------------------------
create view public.player_game_stats
with (security_invoker = on) as
select
  gr.game_id,
  gr.team_id,
  gr.player_id,
  gr.is_starter,
  coalesce(pm.minutes, 0)                                          as minutes,
  coalesce(sum(ge.point_value), 0)                                as points,
  count(*) filter (where ge.event_type in ('made_2','made_3'))    as fgm,
  count(*) filter (where ge.event_type in
        ('made_2','missed_2','made_3','missed_3'))                as fga,
  count(*) filter (where ge.event_type = 'made_3')                as three_pm,
  count(*) filter (where ge.event_type in ('made_3','missed_3'))  as three_pa,
  count(*) filter (where ge.event_type = 'made_ft')               as ftm,
  count(*) filter (where ge.event_type in ('made_ft','missed_ft'))as fta,
  count(*) filter (where ge.event_type = 'rebound')               as reb,
  count(*) filter (where ge.event_type = 'assist')                as ast,
  count(*) filter (where ge.event_type = 'steal')                 as stl,
  count(*) filter (where ge.event_type = 'block')                 as blk,
  count(*) filter (where ge.event_type = 'turnover')              as tov,
  count(*) filter (where ge.event_type = 'foul')                  as pf
from public.game_rosters gr
left join public.game_events ge
  on ge.game_id = gr.game_id
 and ge.player_id = gr.player_id
 and ge.voided = false
left join public.player_minutes pm
  on pm.game_id = gr.game_id
 and pm.player_id = gr.player_id
where gr.is_active = true
group by gr.game_id, gr.team_id, gr.player_id, gr.is_starter, pm.minutes;

-- Per-team, per-game totals ---------------------------------------------------
create view public.team_game_stats
with (security_invoker = on) as
select
  game_id,
  team_id,
  sum(points)   as points,
  sum(fgm)      as fgm,  sum(fga)      as fga,
  sum(three_pm) as three_pm, sum(three_pa) as three_pa,
  sum(ftm)      as ftm,  sum(fta)      as fta,
  sum(reb)      as reb,  sum(ast)      as ast,
  sum(stl)      as stl,  sum(blk)      as blk,
  sum(tov)      as tov,  sum(pf)       as pf
from public.player_game_stats
group by game_id, team_id;

-- Player season totals + per-game averages ------------------------------------
create view public.player_season_totals
with (security_invoker = on) as
select
  p.id   as player_id,
  p.team_id,
  p.name,
  p.jersey_number,
  count(distinct pgs.game_id)                          as games_played,
  coalesce(sum(pgs.points), 0)                         as points,
  coalesce(sum(pgs.reb), 0)                            as reb,
  coalesce(sum(pgs.ast), 0)                            as ast,
  coalesce(sum(pgs.stl), 0)                            as stl,
  coalesce(sum(pgs.blk), 0)                            as blk,
  coalesce(sum(pgs.tov), 0)                            as tov,
  coalesce(sum(pgs.pf), 0)                             as pf,
  coalesce(sum(pgs.minutes), 0)                        as minutes,
  coalesce(sum(pgs.fgm), 0)                            as fgm,
  coalesce(sum(pgs.fga), 0)                            as fga,
  coalesce(sum(pgs.three_pm), 0)                       as three_pm,
  coalesce(sum(pgs.three_pa), 0)                       as three_pa,
  coalesce(sum(pgs.ftm), 0)                            as ftm,
  coalesce(sum(pgs.fta), 0)                            as fta,
  -- averages (guard divide-by-zero)
  round(coalesce(sum(pgs.points),0)::numeric
        / nullif(count(distinct pgs.game_id),0), 1)    as ppg,
  round(coalesce(sum(pgs.reb),0)::numeric
        / nullif(count(distinct pgs.game_id),0), 1)    as rpg,
  round(coalesce(sum(pgs.ast),0)::numeric
        / nullif(count(distinct pgs.game_id),0), 1)    as apg,
  -- shooting percentages
  round(coalesce(sum(pgs.fgm),0)::numeric
        / nullif(sum(pgs.fga),0), 3)                   as fg_pct,
  round(coalesce(sum(pgs.three_pm),0)::numeric
        / nullif(sum(pgs.three_pa),0), 3)              as three_pct,
  round(coalesce(sum(pgs.ftm),0)::numeric
        / nullif(sum(pgs.fta),0), 3)                   as ft_pct,
  -- effective FG% and true shooting %
  round((coalesce(sum(pgs.fgm),0) + 0.5*coalesce(sum(pgs.three_pm),0))::numeric
        / nullif(sum(pgs.fga),0), 3)                   as efg_pct,
  round(coalesce(sum(pgs.points),0)::numeric
        / nullif(2*(sum(pgs.fga) + 0.44*sum(pgs.fta)),0), 3) as ts_pct
from public.players p
left join public.player_game_stats pgs on pgs.player_id = p.id
group by p.id, p.team_id, p.name, p.jersey_number;

-- Standings (from final games only) -------------------------------------------
create view public.standings
with (security_invoker = on) as
with matchups as (
  select
    g.league_id,
    t.team_id,
    t.points        as pf,
    opp.points      as pa
  from public.games g
  join public.team_game_stats t   on t.game_id = g.id
  join public.team_game_stats opp on opp.game_id = g.id and opp.team_id <> t.team_id
  where g.status = 'final'
)
select
  tm.league_id,
  tm.id as team_id,
  tm.name,
  count(m.team_id)                                         as games,
  count(m.team_id) filter (where m.pf > m.pa)              as wins,
  count(m.team_id) filter (where m.pf < m.pa)              as losses,
  coalesce(sum(m.pf), 0)                                   as points_for,
  coalesce(sum(m.pa), 0)                                   as points_against,
  coalesce(sum(m.pf), 0) - coalesce(sum(m.pa), 0)          as point_diff,
  round(count(m.team_id) filter (where m.pf > m.pa)::numeric
        / nullif(count(m.team_id), 0), 3)                 as win_pct
from public.teams tm
left join matchups m on m.team_id = tm.id
group by tm.league_id, tm.id, tm.name;

-- League leaders: one wide row per player; frontend sorts by any column -------
create view public.league_leaders
with (security_invoker = on) as
select
  pst.*,
  t.name as team_name
from public.player_season_totals pst
join public.teams t on t.id = pst.team_id
where pst.games_played > 0;

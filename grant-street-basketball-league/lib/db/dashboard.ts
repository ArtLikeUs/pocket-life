import { createClient } from "@/lib/supabase/server";
import type { StandingsRow, GameStatus } from "@/lib/database.types";

export interface TeamLite {
  id: string;
  name: string;
  logo_url: string | null;
  primary_color: string;
}

export interface GameRow {
  id: string;
  game_date: string;
  game_time: string | null;
  location: string | null;
  status: GameStatus;
  home_team_id: string;
  away_team_id: string;
}

export interface ResultRow extends GameRow {
  home_points: number;
  away_points: number;
}

export async function getCurrentLeagueId(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("leagues").select("id").limit(1).maybeSingle();
  return data?.id ?? null;
}

export async function getTeamMap(): Promise<Map<string, TeamLite>> {
  const supabase = await createClient();
  const { data } = await supabase.from("teams").select("id, name, logo_url, primary_color");
  const map = new Map<string, TeamLite>();
  for (const t of data ?? []) map.set(t.id, t as TeamLite);
  return map;
}

export async function getUpcomingGames(limit = 5): Promise<GameRow[]> {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await supabase
    .from("games")
    .select("id, game_date, game_time, location, status, home_team_id, away_team_id")
    .in("status", ["scheduled", "live"])
    .gte("game_date", today)
    .order("game_date", { ascending: true })
    .order("game_time", { ascending: true })
    .limit(limit);
  return (data ?? []) as GameRow[];
}

export async function getRecentResults(limit = 5): Promise<ResultRow[]> {
  const supabase = await createClient();
  const { data: games } = await supabase
    .from("games")
    .select("id, game_date, game_time, location, status, home_team_id, away_team_id")
    .eq("status", "final")
    .order("game_date", { ascending: false })
    .limit(limit);

  const rows = (games ?? []) as GameRow[];
  if (rows.length === 0) return [];

  const { data: teamStats } = await supabase
    .from("team_game_stats")
    .select("game_id, team_id, points")
    .in("game_id", rows.map((g) => g.id));

  const pointsByGameTeam = new Map<string, number>();
  for (const s of teamStats ?? []) {
    pointsByGameTeam.set(`${s.game_id}:${s.team_id}`, s.points);
  }

  return rows.map((g) => ({
    ...g,
    home_points: pointsByGameTeam.get(`${g.id}:${g.home_team_id}`) ?? 0,
    away_points: pointsByGameTeam.get(`${g.id}:${g.away_team_id}`) ?? 0,
  }));
}

export async function getStandings(): Promise<StandingsRow[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("standings").select("*");
  return ((data ?? []) as StandingsRow[]).sort(
    (a, b) => (b.win_pct ?? 0) - (a.win_pct ?? 0) || b.point_diff - a.point_diff,
  );
}

export interface ScorerRow {
  player_id: string;
  name: string;
  team_name: string;
  ppg: number | null;
  points: number;
}

export async function getTopScorers(limit = 5): Promise<ScorerRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("league_leaders")
    .select("player_id, name, team_name, ppg, points")
    .order("ppg", { ascending: false, nullsFirst: false })
    .limit(limit);
  return (data ?? []) as ScorerRow[];
}

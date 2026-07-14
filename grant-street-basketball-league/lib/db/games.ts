import { createClient } from "@/lib/supabase/server";
import type { Database, GameStatus } from "@/lib/database.types";

export type Game = Database["public"]["Tables"]["games"]["Row"];

export interface GameWithTeams extends Game {
  home_team_name: string;
  away_team_name: string;
}

async function attachTeamNames(games: Game[]): Promise<GameWithTeams[]> {
  if (games.length === 0) return [];
  const supabase = await createClient();
  const { data: teams } = await supabase.from("teams").select("id, name");
  const names = new Map((teams ?? []).map((t) => [t.id, t.name]));
  return games.map((g) => ({
    ...g,
    home_team_name: names.get(g.home_team_id) ?? "—",
    away_team_name: names.get(g.away_team_id) ?? "—",
  }));
}

export async function getGames(statuses?: GameStatus[]): Promise<GameWithTeams[]> {
  const supabase = await createClient();
  let query = supabase.from("games").select("*");
  if (statuses && statuses.length) query = query.in("status", statuses);
  const { data } = await query
    .order("game_date", { ascending: true })
    .order("game_time", { ascending: true });
  return attachTeamNames(data ?? []);
}

export async function getGame(id: string): Promise<GameWithTeams | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("games").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  return (await attachTeamNames([data]))[0];
}

/** Map of `${gameId}:${teamId}` -> points, for the given games. */
export async function getScoresByGame(gameIds: string[]): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (gameIds.length === 0) return map;
  const supabase = await createClient();
  const { data } = await supabase
    .from("team_game_stats")
    .select("game_id, team_id, points")
    .in("game_id", gameIds);
  for (const s of data ?? []) map.set(`${s.game_id}:${s.team_id}`, s.points);
  return map;
}

import { createClient } from "@/lib/supabase/server";
import type { PlayerSeasonTotalsRow, LeagueLeaderRow, StandingsRow } from "@/lib/database.types";

export async function getPlayerSeason(playerId: string): Promise<PlayerSeasonTotalsRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("player_season_totals")
    .select("*")
    .eq("player_id", playerId)
    .maybeSingle();
  return data ?? null;
}

export async function getLeagueLeaders(): Promise<LeagueLeaderRow[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("league_leaders").select("*");
  return data ?? [];
}

export async function getStandings(): Promise<StandingsRow[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("standings").select("*");
  return (data ?? []).sort(
    (a, b) => (b.win_pct ?? 0) - (a.win_pct ?? 0) || b.point_diff - a.point_diff,
  );
}

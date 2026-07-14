import { createClient } from "@/lib/supabase/server";
import type { StatEvent } from "@/lib/stats/types";

export interface RosterEntry {
  player_id: string;
  team_id: string;
  name: string;
  jersey_number: number;
  is_active: boolean;
  is_starter: boolean;
}

/** Players on both of a game's teams, with any saved per-game roster state. */
export async function getSetupRoster(
  homeTeamId: string,
  awayTeamId: string,
  gameId: string,
): Promise<RosterEntry[]> {
  const supabase = await createClient();
  const [{ data: players }, { data: rosters }] = await Promise.all([
    supabase.from("players").select("id, team_id, name, jersey_number")
      .in("team_id", [homeTeamId, awayTeamId]).order("jersey_number"),
    supabase.from("game_rosters").select("player_id, is_active, is_starter").eq("game_id", gameId),
  ]);
  const saved = new Map((rosters ?? []).map((r) => [r.player_id, r]));
  return (players ?? []).map((p) => {
    const s = saved.get(p.id);
    return {
      player_id: p.id,
      team_id: p.team_id,
      name: p.name,
      jersey_number: p.jersey_number,
      // Default everyone active when no roster has been saved yet.
      is_active: s ? s.is_active : true,
      is_starter: s ? s.is_starter : false,
    };
  });
}

/** The locked, active roster for a live game / box score. */
export async function getActiveRoster(gameId: string): Promise<RosterEntry[]> {
  const supabase = await createClient();
  const { data: rosters } = await supabase
    .from("game_rosters").select("player_id, team_id, is_active, is_starter")
    .eq("game_id", gameId).eq("is_active", true);
  const ids = (rosters ?? []).map((r) => r.player_id);
  if (ids.length === 0) return [];
  const { data: players } = await supabase
    .from("players").select("id, name, jersey_number").in("id", ids);
  const pmap = new Map((players ?? []).map((p) => [p.id, p]));
  return (rosters ?? []).map((r) => ({
    player_id: r.player_id,
    team_id: r.team_id,
    name: pmap.get(r.player_id)?.name ?? "—",
    jersey_number: pmap.get(r.player_id)?.jersey_number ?? 0,
    is_active: r.is_active,
    is_starter: r.is_starter,
  })).sort((a, b) => a.jersey_number - b.jersey_number);
}

export interface GameEventRow extends StatEvent {
  game_clock: string | null;
  created_at: string;
}

export async function getGameEvents(gameId: string): Promise<GameEventRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("game_events")
    .select("id, player_id, team_id, event_type, period, voided, seq, game_clock, created_at")
    .eq("game_id", gameId)
    .order("seq", { ascending: true });
  return (data ?? []) as GameEventRow[];
}

export async function getGameMinutes(gameId: string): Promise<Map<string, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("player_minutes").select("player_id, minutes").eq("game_id", gameId);
  return new Map((data ?? []).map((m) => [m.player_id, m.minutes]));
}

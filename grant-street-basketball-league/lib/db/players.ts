import { createClient } from "@/lib/supabase/server";
import type { Player } from "@/lib/db/teams";

export type { Player };

export interface PlayerWithTeam extends Player {
  team_name: string;
}

export async function getPlayer(id: string): Promise<Player | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("players").select("*").eq("id", id).maybeSingle();
  return data ?? null;
}

export async function getAllPlayersWithTeam(): Promise<PlayerWithTeam[]> {
  const supabase = await createClient();
  const [{ data: players }, { data: teams }] = await Promise.all([
    supabase.from("players").select("*").order("jersey_number"),
    supabase.from("teams").select("id, name"),
  ]);
  const names = new Map((teams ?? []).map((t) => [t.id, t.name]));
  return (players ?? []).map((p) => ({ ...p, team_name: names.get(p.team_id) ?? "—" }));
}

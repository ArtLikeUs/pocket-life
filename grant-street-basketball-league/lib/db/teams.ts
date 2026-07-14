import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

export type Team = Database["public"]["Tables"]["teams"]["Row"];
export type Player = Database["public"]["Tables"]["players"]["Row"];

export async function getTeams(): Promise<Team[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("teams").select("*").order("name");
  return data ?? [];
}

export async function getTeam(id: string): Promise<Team | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("teams").select("*").eq("id", id).maybeSingle();
  return data ?? null;
}

export async function getTeamRoster(teamId: string): Promise<Player[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("players")
    .select("*")
    .eq("team_id", teamId)
    .order("jersey_number");
  return data ?? [];
}

export async function getPlayerCount(teamId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("players")
    .select("id", { count: "exact", head: true })
    .eq("team_id", teamId);
  return count ?? 0;
}

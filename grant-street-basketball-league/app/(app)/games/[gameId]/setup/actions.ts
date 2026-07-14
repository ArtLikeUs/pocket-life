"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Confirms the pre-game setup: writes the per-game roster (active + starters)
 * and flips the game to `live`. Replaces any prior roster for the game.
 */
export async function confirmGameSetup(gameId: string, formData: FormData): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const { data: game } = await supabase
    .from("games").select("home_team_id, away_team_id").eq("id", gameId).maybeSingle();
  if (!game) redirect("/admin/schedule");

  const { data: players } = await supabase
    .from("players").select("id, team_id")
    .in("team_id", [game.home_team_id, game.away_team_id]);

  const activeSet = new Set(String(formData.get("active") ?? "").split(",").filter(Boolean));
  const starterSet = new Set(String(formData.get("starters") ?? "").split(",").filter(Boolean));

  const rows = (players ?? []).map((p) => ({
    game_id: gameId,
    player_id: p.id,
    team_id: p.team_id,
    is_active: activeSet.has(p.id),
    is_starter: starterSet.has(p.id),
  }));

  await supabase.from("game_rosters").delete().eq("game_id", gameId);
  if (rows.length) await supabase.from("game_rosters").insert(rows);
  await supabase.from("games").update({ status: "live" }).eq("id", gameId);

  revalidatePath("/admin/schedule");
  redirect(`/games/${gameId}/live`);
}

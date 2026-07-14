"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCurrentLeagueId } from "@/lib/db/league";

const GameSchema = z.object({
  home_team_id: z.string().uuid("Select the home team"),
  away_team_id: z.string().uuid("Select the away team"),
  game_date: z.string().min(1, "Date is required"),
  game_time: z.string().optional().or(z.literal("")),
  location: z.string().trim().max(80).optional().or(z.literal("")),
  status: z.enum(["scheduled", "live", "final"]).default("scheduled"),
}).refine((d) => d.home_team_id !== d.away_team_id, {
  message: "Home and away teams must differ",
  path: ["away_team_id"],
});

export type GameFormState = { error: string | null };

function parse(formData: FormData) {
  return GameSchema.safeParse({
    home_team_id: formData.get("home_team_id"),
    away_team_id: formData.get("away_team_id"),
    game_date: formData.get("game_date"),
    game_time: formData.get("game_time") ?? "",
    location: formData.get("location") ?? "",
    status: formData.get("status") ?? "scheduled",
  });
}

function payload(d: z.infer<typeof GameSchema>) {
  return {
    home_team_id: d.home_team_id,
    away_team_id: d.away_team_id,
    game_date: d.game_date,
    game_time: d.game_time || null,
    location: d.location || null,
    status: d.status,
  };
}

export async function createGame(_prev: GameFormState, formData: FormData): Promise<GameFormState> {
  await requireAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const leagueId = await getCurrentLeagueId();
  if (!leagueId) return { error: "No league found. Run the seed first." };

  const supabase = await createClient();
  const { error } = await supabase.from("games").insert({ league_id: leagueId, ...payload(parsed.data) });
  if (error) return { error: error.message };

  revalidatePath("/admin/schedule");
  revalidatePath("/schedule");
  redirect("/admin/schedule");
}

export async function updateGame(gameId: string, _prev: GameFormState, formData: FormData): Promise<GameFormState> {
  await requireAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("games").update(payload(parsed.data)).eq("id", gameId);
  if (error) return { error: error.message };

  revalidatePath("/admin/schedule");
  revalidatePath("/schedule");
  revalidatePath(`/games/${gameId}/box-score`);
  redirect("/admin/schedule");
}

export async function deleteGame(formData: FormData): Promise<void> {
  await requireAdmin();
  const gameId = String(formData.get("gameId"));
  const supabase = await createClient();
  await supabase.from("games").delete().eq("id", gameId);
  revalidatePath("/admin/schedule");
  revalidatePath("/schedule");
  redirect("/admin/schedule");
}

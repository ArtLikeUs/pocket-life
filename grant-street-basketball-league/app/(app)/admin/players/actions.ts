"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getPlayerCount } from "@/lib/db/teams";

const PlayerSchema = z.object({
  team_id: z.string().uuid("Select a team"),
  name: z.string().trim().min(1, "Player name is required").max(60),
  jersey_number: z.coerce.number().int().min(0).max(99),
  position: z.string().trim().max(20).optional().or(z.literal("")),
  height: z.string().trim().max(10).optional().or(z.literal("")),
  weight: z.string().trim().max(10).optional().or(z.literal("")),
  photo_url: z.string().url().optional().or(z.literal("")),
});

export type PlayerFormState = { error: string | null };

function parse(formData: FormData) {
  return PlayerSchema.safeParse({
    team_id: formData.get("team_id"),
    name: formData.get("name"),
    jersey_number: formData.get("jersey_number"),
    position: formData.get("position") ?? "",
    height: formData.get("height") ?? "",
    weight: formData.get("weight") ?? "",
    photo_url: formData.get("photo_url") ?? "",
  });
}

function payload(d: z.infer<typeof PlayerSchema>) {
  return {
    team_id: d.team_id,
    name: d.name,
    jersey_number: d.jersey_number,
    position: d.position || null,
    height: d.height || null,
    weight: d.weight || null,
    photo_url: d.photo_url || null,
  };
}

export async function createPlayer(_prev: PlayerFormState, formData: FormData): Promise<PlayerFormState> {
  await requireAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  if ((await getPlayerCount(parsed.data.team_id)) >= 12) {
    return { error: "This team already has 12 players (roster limit)." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("players").insert(payload(parsed.data));
  if (error) {
    return { error: error.code === "23505"
      ? "That jersey number is already taken on this team."
      : error.message };
  }
  revalidatePath("/admin/players");
  revalidatePath("/players");
  redirect("/admin/players");
}

export async function updatePlayer(playerId: string, _prev: PlayerFormState, formData: FormData): Promise<PlayerFormState> {
  await requireAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("players").update(payload(parsed.data)).eq("id", playerId);
  if (error) {
    return { error: error.code === "23505"
      ? "That jersey number is already taken on this team."
      : error.message };
  }
  revalidatePath("/admin/players");
  revalidatePath(`/players/${playerId}`);
  redirect("/admin/players");
}

export async function deletePlayer(formData: FormData): Promise<void> {
  await requireAdmin();
  const playerId = String(formData.get("playerId"));
  const supabase = await createClient();
  await supabase.from("players").delete().eq("id", playerId);
  revalidatePath("/admin/players");
  revalidatePath("/players");
  redirect("/admin/players");
}

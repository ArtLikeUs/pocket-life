"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCurrentLeagueId } from "@/lib/db/league";

const TeamSchema = z.object({
  name: z.string().trim().min(1, "Team name is required").max(60),
  coach: z.string().trim().max(60).optional().or(z.literal("")),
  primary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color").default("#ff7a1a"),
  secondary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color").default("#14181d"),
  logo_url: z.string().url().optional().or(z.literal("")),
});

export type TeamFormState = { error: string | null };

function parse(formData: FormData) {
  return TeamSchema.safeParse({
    name: formData.get("name"),
    coach: formData.get("coach") ?? "",
    primary_color: formData.get("primary_color") ?? "#ff7a1a",
    secondary_color: formData.get("secondary_color") ?? "#14181d",
    logo_url: formData.get("logo_url") ?? "",
  });
}

export async function createTeam(_prev: TeamFormState, formData: FormData): Promise<TeamFormState> {
  await requireAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const leagueId = await getCurrentLeagueId();
  if (!leagueId) return { error: "No league found. Run the seed first." };

  const supabase = await createClient();
  const { error } = await supabase.from("teams").insert({
    league_id: leagueId,
    name: parsed.data.name,
    coach: parsed.data.coach || null,
    primary_color: parsed.data.primary_color,
    secondary_color: parsed.data.secondary_color,
    logo_url: parsed.data.logo_url || null,
  });
  if (error) return { error: error.message };

  revalidatePath("/admin/teams");
  revalidatePath("/teams");
  redirect("/admin/teams");
}

export async function updateTeam(teamId: string, _prev: TeamFormState, formData: FormData): Promise<TeamFormState> {
  await requireAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("teams").update({
    name: parsed.data.name,
    coach: parsed.data.coach || null,
    primary_color: parsed.data.primary_color,
    secondary_color: parsed.data.secondary_color,
    logo_url: parsed.data.logo_url || null,
  }).eq("id", teamId);
  if (error) return { error: error.message };

  revalidatePath("/admin/teams");
  revalidatePath(`/teams/${teamId}`);
  revalidatePath("/teams");
  redirect("/admin/teams");
}

export async function deleteTeam(formData: FormData): Promise<void> {
  await requireAdmin();
  const teamId = String(formData.get("teamId"));
  const supabase = await createClient();
  await supabase.from("teams").delete().eq("id", teamId);
  revalidatePath("/admin/teams");
  revalidatePath("/teams");
  redirect("/admin/teams");
}

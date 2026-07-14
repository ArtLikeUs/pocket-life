"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Reopen a completed game for editing — sets it back to live. */
export async function reopenGame(gameId: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("games").update({ status: "live" }).eq("id", gameId);
  revalidatePath(`/games/${gameId}/box-score`);
  redirect(`/games/${gameId}/live`);
}

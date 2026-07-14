import { createClient } from "@/lib/supabase/server";

/** The active league id (single-league app; first row). Null before seed. */
export async function getCurrentLeagueId(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("leagues").select("id").limit(1).maybeSingle();
  return data?.id ?? null;
}

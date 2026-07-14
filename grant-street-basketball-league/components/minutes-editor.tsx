"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { RosterEntry } from "@/lib/db/live";

/** Manual minutes entry (never auto-calculated). Admin-only, editable anytime. */
export function MinutesEditor({
  gameId, roster, initial,
}: {
  gameId: string;
  roster: RosterEntry[];
  initial: Record<string, number>;
}) {
  const supabase = createClient();
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(
    () => Object.fromEntries(roster.map((r) => [r.player_id, String(initial[r.player_id] ?? "")])),
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save() {
    setSaving(true);
    setSaved(false);
    const rows = roster.map((r) => ({
      game_id: gameId,
      player_id: r.player_id,
      minutes: Number(values[r.player_id] || 0),
    }));
    await supabase.from("player_minutes").upsert(rows, { onConflict: "game_id,player_id" });
    setSaving(false);
    setSaved(true);
    router.refresh();
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Minutes (manual)</h3>
      <div className="grid gap-2 sm:grid-cols-2">
        {roster.map((r) => (
          <label key={r.player_id} className="flex items-center gap-2 text-sm">
            <span className="flex-1 truncate">#{r.jersey_number} {r.name}</span>
            <input
              type="number" min={0} max={60} step={0.5}
              value={values[r.player_id]}
              onChange={(e) => setValues((v) => ({ ...v, [r.player_id]: e.target.value }))}
              className="w-20 rounded-md border border-border bg-surface-2 px-2 py-1.5 text-center"
            />
          </label>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button onClick={save} disabled={saving}
          className="touch-btn rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-fg disabled:opacity-60">
          {saving ? "Saving…" : "Save minutes"}
        </button>
        {saved && <span className="text-sm text-good">Saved</span>}
      </div>
    </div>
  );
}

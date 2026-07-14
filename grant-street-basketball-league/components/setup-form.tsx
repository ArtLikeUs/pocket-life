"use client";

import { useState } from "react";
import type { RosterEntry } from "@/lib/db/live";

interface TeamInfo { id: string; name: string }

export function SetupForm({
  roster, home, away, action, live,
}: {
  roster: RosterEntry[];
  home: TeamInfo;
  away: TeamInfo;
  action: (formData: FormData) => Promise<void>;
  live: boolean;
}) {
  const [state, setState] = useState<Record<string, { active: boolean; starter: boolean }>>(
    () => Object.fromEntries(roster.map((r) => [r.player_id, { active: r.is_active, starter: r.is_starter }])),
  );

  const toggle = (id: string, key: "active" | "starter") =>
    setState((s) => {
      const cur = s[id];
      const next = { ...cur, [key]: !cur[key] };
      if (key === "starter" && next.starter) next.active = true; // a starter must be active
      if (key === "active" && !next.active) next.starter = false;
      return { ...s, [id]: next };
    });

  const activeIds = Object.entries(state).filter(([, v]) => v.active).map(([id]) => id);
  const starterIds = Object.entries(state).filter(([, v]) => v.starter).map(([id]) => id);

  const renderTeam = (team: TeamInfo) => {
    const players = roster.filter((r) => r.team_id === team.id);
    const starters = players.filter((p) => state[p.player_id]?.starter).length;
    return (
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">{team.name}</h2>
          <span className="text-xs text-muted">{starters} starters</span>
        </div>
        <ul className="space-y-1">
          {players.map((p) => {
            const st = state[p.player_id];
            return (
              <li key={p.player_id}
                className={`flex items-center gap-2 rounded-lg px-2 py-2 ${st?.active ? "" : "opacity-40"}`}>
                <span className="w-8 text-center font-mono text-sm text-muted">#{p.jersey_number}</span>
                <span className="flex-1 text-sm font-medium">{p.name}</span>
                <button type="button" onClick={() => toggle(p.player_id, "starter")}
                  className={`touch-btn rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                    st?.starter ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted"}`}>
                  Starter
                </button>
                <button type="button" onClick={() => toggle(p.player_id, "active")}
                  className={`touch-btn rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                    st?.active ? "bg-good/20 text-good" : "bg-surface-2 text-muted"}`}>
                  {st?.active ? "Active" : "Inactive"}
                </button>
              </li>
            );
          })}
          {players.length === 0 && <li className="px-2 py-4 text-sm text-muted">No players on this team.</li>}
        </ul>
      </div>
    );
  };

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="active" value={activeIds.join(",")} />
      <input type="hidden" name="starters" value={starterIds.join(",")} />
      <div className="grid gap-4 md:grid-cols-2">
        {renderTeam(away)}
        {renderTeam(home)}
      </div>
      <div className="flex items-center gap-3">
        <button type="submit"
          className="touch-btn rounded-lg bg-accent px-5 py-3 font-semibold text-accent-fg">
          {live ? "Update roster & resume" : "Confirm & start game"}
        </button>
        <span className="text-sm text-muted">{activeIds.length} active players</span>
      </div>
    </form>
  );
}

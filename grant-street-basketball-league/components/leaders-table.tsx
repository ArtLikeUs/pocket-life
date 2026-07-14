"use client";

import { useMemo, useState } from "react";
import type { LeagueLeaderRow } from "@/lib/database.types";
import { fmtPct } from "@/lib/format";

type StatKey = keyof LeagueLeaderRow;
type Col = { key: StatKey; label: string; kind: "num" | "pct" };

const COLUMNS: Col[] = [
  { key: "ppg", label: "PPG", kind: "num" },
  { key: "rpg", label: "RPG", kind: "num" },
  { key: "apg", label: "APG", kind: "num" },
  { key: "points", label: "PTS", kind: "num" },
  { key: "reb", label: "REB", kind: "num" },
  { key: "ast", label: "AST", kind: "num" },
  { key: "stl", label: "STL", kind: "num" },
  { key: "blk", label: "BLK", kind: "num" },
  { key: "fg_pct", label: "FG%", kind: "pct" },
  { key: "three_pct", label: "3P%", kind: "pct" },
  { key: "ft_pct", label: "FT%", kind: "pct" },
  { key: "ts_pct", label: "TS%", kind: "pct" },
];

export function LeadersTable({ rows }: { rows: LeagueLeaderRow[] }) {
  const [sortKey, setSortKey] = useState<StatKey>("ppg");

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => (Number(b[sortKey] ?? 0)) - (Number(a[sortKey] ?? 0)));
  }, [rows, sortKey]);

  const activeCol = COLUMNS.find((c) => c.key === sortKey)!;
  const format = (row: LeagueLeaderRow, col: Col) =>
    col.kind === "pct" ? fmtPct(row[col.key] as number | null) : String(row[col.key] ?? 0);

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {COLUMNS.map((c) => (
          <button
            key={c.key}
            onClick={() => setSortKey(c.key)}
            className={`touch-btn rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
              sortKey === c.key ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted hover:text-foreground"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="text-muted">
            <tr className="border-b border-border text-left">
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Player</th>
              <th className="px-4 py-3 font-medium">Team</th>
              <th className="px-3 py-3 text-center font-medium">GP</th>
              <th className="px-3 py-3 text-center font-medium text-accent">{activeCol.label}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => (
              <tr key={r.player_id} className="border-b border-border/50 last:border-0">
                <td className="px-4 py-3 text-muted">{i + 1}</td>
                <td className="px-4 py-3 font-medium">{r.name}</td>
                <td className="px-4 py-3 text-muted">{r.team_name}</td>
                <td className="px-3 py-3 text-center text-muted">{r.games_played}</td>
                <td className="px-3 py-3 text-center font-mono font-semibold text-accent">
                  {format(r, activeCol)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

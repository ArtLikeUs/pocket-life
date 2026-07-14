import { getStandings } from "@/lib/db/stats";
import { PageHeader, EmptyState } from "@/components/ui";
import { fmtWinPct } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function StandingsPage() {
  const rows = await getStandings();

  return (
    <div>
      <PageHeader title="Standings" />
      {rows.length === 0 ? (
        <EmptyState>Standings appear once games are marked final.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-sm">
            <thead className="text-muted">
              <tr className="border-b border-border text-left">
                <th className="px-4 py-3 font-medium">#</th>
                <th className="px-4 py-3 font-medium">Team</th>
                <th className="px-3 py-3 text-center font-medium">W</th>
                <th className="px-3 py-3 text-center font-medium">L</th>
                <th className="px-3 py-3 text-center font-medium">Pct</th>
                <th className="px-3 py-3 text-center font-medium">PF</th>
                <th className="px-3 py-3 text-center font-medium">PA</th>
                <th className="px-3 py-3 text-center font-medium">Diff</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.team_id} className="border-b border-border/50 last:border-0">
                  <td className="px-4 py-3 text-muted">{i + 1}</td>
                  <td className="px-4 py-3 font-medium">{r.name}</td>
                  <td className="px-3 py-3 text-center">{r.wins}</td>
                  <td className="px-3 py-3 text-center">{r.losses}</td>
                  <td className="px-3 py-3 text-center font-mono">{fmtWinPct(r.win_pct)}</td>
                  <td className="px-3 py-3 text-center text-muted">{r.points_for}</td>
                  <td className="px-3 py-3 text-center text-muted">{r.points_against}</td>
                  <td className={`px-3 py-3 text-center font-mono ${r.point_diff > 0 ? "text-good" : r.point_diff < 0 ? "text-bad" : "text-muted"}`}>
                    {r.point_diff > 0 ? "+" : ""}{r.point_diff}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

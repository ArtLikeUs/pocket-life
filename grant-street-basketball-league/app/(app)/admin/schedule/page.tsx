import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getGames } from "@/lib/db/games";
import { PageHeader, EmptyState, LinkButton } from "@/components/ui";
import { fmtDate, fmtTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  scheduled: "bg-surface-2 text-muted",
  live: "bg-accent text-accent-fg",
  final: "bg-good/15 text-good",
};

export default async function AdminSchedulePage() {
  await requireAdmin();
  const games = await getGames();

  return (
    <div>
      <PageHeader
        title="Schedule"
        subtitle={`${games.length} games`}
        action={<LinkButton href="/admin/schedule/new">+ New game</LinkButton>}
      />
      {games.length === 0 ? (
        <EmptyState>No games scheduled yet.</EmptyState>
      ) : (
        <ul className="space-y-2">
          {games.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3">
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${STATUS_STYLES[g.status]}`}>
                {g.status}
              </span>
              <span className="flex-1 font-medium">{g.away_team_name} @ {g.home_team_name}</span>
              <span className="text-sm text-muted">
                {fmtDate(g.game_date)}{g.game_time ? ` · ${fmtTime(g.game_time)}` : ""}
              </span>
              <div className="flex gap-2">
                {g.status !== "final" && (
                  <Link href={`/games/${g.id}/setup`} className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-fg">
                    {g.status === "live" ? "Resume" : "Set up"}
                  </Link>
                )}
                {g.status === "final" && (
                  <Link href={`/games/${g.id}/box-score`} className="rounded-lg border border-border px-3 py-1.5 text-sm">
                    Box score
                  </Link>
                )}
                <Link href={`/admin/schedule/${g.id}`} className="rounded-lg border border-border px-3 py-1.5 text-sm">
                  Edit
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

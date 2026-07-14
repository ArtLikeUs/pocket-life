import Link from "next/link";
import { getGames, getScoresByGame } from "@/lib/db/games";
import { PageHeader, EmptyState } from "@/components/ui";
import { fmtDate, fmtTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const [upcoming, finals] = await Promise.all([
    getGames(["scheduled", "live"]),
    getGames(["final"]),
  ]);
  const scores = await getScoresByGame(finals.map((g) => g.id));

  return (
    <div className="space-y-8">
      <div>
        <PageHeader title="Schedule" />
        {upcoming.length === 0 ? (
          <EmptyState>No upcoming games.</EmptyState>
        ) : (
          <ul className="space-y-2">
            {upcoming.map((g) => (
              <li key={g.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3">
                {g.status === "live" && (
                  <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-fg">LIVE</span>
                )}
                <span className="flex-1 font-medium">{g.away_team_name} @ {g.home_team_name}</span>
                <span className="text-sm text-muted">
                  {fmtDate(g.game_date)}{g.game_time ? ` · ${fmtTime(g.game_time)}` : ""}
                  {g.location ? ` · ${g.location}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Results</h2>
        {finals.length === 0 ? (
          <EmptyState>No completed games yet.</EmptyState>
        ) : (
          <ul className="space-y-2">
            {finals.map((g) => {
              const home = scores.get(`${g.id}:${g.home_team_id}`) ?? 0;
              const away = scores.get(`${g.id}:${g.away_team_id}`) ?? 0;
              const homeWon = home >= away;
              return (
                <li key={g.id}>
                  <Link href={`/games/${g.id}/box-score`}
                    className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 hover:border-accent">
                    <span className="flex-1">
                      <span className={away > home ? "font-semibold" : ""}>{g.away_team_name}</span>
                      <span className="text-muted"> @ </span>
                      <span className={homeWon ? "font-semibold" : ""}>{g.home_team_name}</span>
                    </span>
                    <span className="font-mono">
                      <span className={away > home ? "font-bold" : "text-muted"}>{away}</span>
                      {" – "}
                      <span className={homeWon ? "font-bold" : "text-muted"}>{home}</span>
                    </span>
                    <span className="text-sm text-muted">{fmtDate(g.game_date)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

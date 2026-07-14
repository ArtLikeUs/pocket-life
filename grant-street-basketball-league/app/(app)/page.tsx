import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import {
  getTeamMap,
  getUpcomingGames,
  getRecentResults,
  getStandings,
  getTopScorers,
} from "@/lib/db/dashboard";

export const dynamic = "force-dynamic";

function Card({ title, action, children }: {
  title: string; action?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted">{children}</p>;
}

export default async function DashboardPage() {
  const [user, teams, upcoming, recent, standings, scorers] = await Promise.all([
    getSessionUser(),
    getTeamMap(),
    getUpcomingGames(5),
    getRecentResults(5),
    getStandings(),
    getTopScorers(5),
  ]);

  const teamName = (id: string) => teams.get(id)?.name ?? "—";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome{user?.displayName ? `, ${user.displayName}` : ""}
        </h1>
        <p className="text-sm text-muted">Grant Street Basketball League · 2026</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Upcoming Games" action={<Link href="/schedule" className="text-xs text-accent">Schedule →</Link>}>
          {upcoming.length === 0 ? (
            <Empty>No upcoming games scheduled.</Empty>
          ) : (
            <ul className="divide-y divide-border">
              {upcoming.map((g) => (
                <li key={g.id} className="flex items-center justify-between py-2 text-sm">
                  <span>{teamName(g.away_team_id)} @ {teamName(g.home_team_id)}</span>
                  <span className="text-muted">
                    {g.game_date}{g.game_time ? ` · ${g.game_time.slice(0, 5)}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Recent Results">
          {recent.length === 0 ? (
            <Empty>No completed games yet.</Empty>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((g) => {
                const homeWon = g.home_points >= g.away_points;
                return (
                  <li key={g.id} className="flex items-center justify-between py-2 text-sm">
                    <Link href={`/games/${g.id}/box-score`} className="hover:text-accent">
                      {teamName(g.away_team_id)} @ {teamName(g.home_team_id)}
                    </Link>
                    <span className="font-mono">
                      <span className={homeWon ? "text-muted" : "font-semibold"}>{g.away_points}</span>
                      {" – "}
                      <span className={homeWon ? "font-semibold" : "text-muted"}>{g.home_points}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="Standings" action={<Link href="/standings" className="text-xs text-accent">Full →</Link>}>
          {standings.length === 0 ? (
            <Empty>Standings appear after the first final game.</Empty>
          ) : (
            <ol className="space-y-1 text-sm">
              {standings.slice(0, 5).map((s, i) => (
                <li key={s.team_id} className="flex items-center justify-between py-1">
                  <span><span className="mr-2 text-muted">{i + 1}</span>{s.name}</span>
                  <span className="font-mono text-muted">{s.wins}-{s.losses}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card title="Scoring Leaders" action={<Link href="/leaders" className="text-xs text-accent">All →</Link>}>
          {scorers.length === 0 ? (
            <Empty>No stats recorded yet.</Empty>
          ) : (
            <ol className="space-y-1 text-sm">
              {scorers.map((p, i) => (
                <li key={p.player_id} className="flex items-center justify-between py-1">
                  <span><span className="mr-2 text-muted">{i + 1}</span>{p.name}</span>
                  <span className="font-mono text-accent">{p.ppg ?? 0} PPG</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}

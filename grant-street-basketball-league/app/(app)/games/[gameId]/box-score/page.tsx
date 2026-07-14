import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getGame } from "@/lib/db/games";
import { getActiveRoster, getGameEvents, getGameMinutes, type RosterEntry } from "@/lib/db/live";
import { PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { MinutesEditor } from "@/components/minutes-editor";
import { reopenGame } from "./actions";
import {
  playerStatLines, teamStatLine, shootingPercentages, pointValue,
} from "@/lib/stats/engine";
import type { StatEvent, StatLine, GamePeriod } from "@/lib/stats/types";
import { EMPTY_STAT_LINE } from "@/lib/stats/types";
import { fmtPct, fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const DISPLAY_PERIODS: GamePeriod[] = ["Q1", "Q2", "Q3", "Q4", "OT1", "OT2"];

function TeamTable({
  teamName, players, lines, minutes,
}: {
  teamName: string;
  players: RosterEntry[];
  lines: Map<string, StatLine>;
  minutes: Map<string, number>;
}) {
  const total: StatLine = { ...EMPTY_STAT_LINE };
  let totalMin = 0;
  for (const p of players) {
    const l = lines.get(p.player_id) ?? EMPTY_STAT_LINE;
    (Object.keys(total) as (keyof StatLine)[]).forEach((k) => (total[k] += l[k]));
    totalMin += minutes.get(p.player_id) ?? 0;
  }
  const teamPct = shootingPercentages(total);

  const Cell = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
    <td className={`px-2 py-2 text-center tabular-nums ${className}`}>{children}</td>
  );

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <div className="border-b border-border px-4 py-2 font-semibold">{teamName}</div>
      <table className="w-full text-xs sm:text-sm">
        <thead className="text-muted">
          <tr className="border-b border-border text-center">
            <th className="px-2 py-2 text-left font-medium">Player</th>
            <th className="px-2 py-2 font-medium">MIN</th>
            <th className="px-2 py-2 font-medium">PTS</th>
            <th className="px-2 py-2 font-medium">FG</th>
            <th className="px-2 py-2 font-medium">3P</th>
            <th className="px-2 py-2 font-medium">FT</th>
            <th className="px-2 py-2 font-medium">REB</th>
            <th className="px-2 py-2 font-medium">AST</th>
            <th className="px-2 py-2 font-medium">STL</th>
            <th className="px-2 py-2 font-medium">BLK</th>
            <th className="px-2 py-2 font-medium">TO</th>
            <th className="px-2 py-2 font-medium">PF</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) => {
            const l = lines.get(p.player_id) ?? EMPTY_STAT_LINE;
            return (
              <tr key={p.player_id} className="border-b border-border/50">
                <td className="px-2 py-2 text-left">
                  <span className="font-mono text-muted">#{p.jersey_number}</span> {p.name}
                  {p.is_starter && <span className="ml-1 text-[10px] text-accent">★</span>}
                </td>
                <Cell className="text-muted">{minutes.get(p.player_id) ?? 0}</Cell>
                <Cell className="font-semibold">{l.points}</Cell>
                <Cell>{l.fgm}-{l.fga}</Cell>
                <Cell>{l.three_pm}-{l.three_pa}</Cell>
                <Cell>{l.ftm}-{l.fta}</Cell>
                <Cell>{l.reb}</Cell><Cell>{l.ast}</Cell><Cell>{l.stl}</Cell>
                <Cell>{l.blk}</Cell><Cell>{l.tov}</Cell><Cell>{l.pf}</Cell>
              </tr>
            );
          })}
          <tr className="border-t border-border font-semibold">
            <td className="px-2 py-2 text-left">Team</td>
            <Cell className="text-muted">{totalMin || "—"}</Cell>
            <Cell>{total.points}</Cell>
            <Cell>{total.fgm}-{total.fga}</Cell>
            <Cell>{total.three_pm}-{total.three_pa}</Cell>
            <Cell>{total.ftm}-{total.fta}</Cell>
            <Cell>{total.reb}</Cell><Cell>{total.ast}</Cell><Cell>{total.stl}</Cell>
            <Cell>{total.blk}</Cell><Cell>{total.tov}</Cell><Cell>{total.pf}</Cell>
          </tr>
        </tbody>
      </table>
      <div className="px-4 py-2 text-xs text-muted">
        FG {fmtPct(teamPct.fg_pct)} · 3P {fmtPct(teamPct.three_pct)} · FT {fmtPct(teamPct.ft_pct)} · eFG {fmtPct(teamPct.efg_pct)} · TS {fmtPct(teamPct.ts_pct)}
      </div>
    </div>
  );
}

export default async function BoxScorePage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  const game = await getGame(gameId);
  if (!game) notFound();

  const [roster, events, minutes, user] = await Promise.all([
    getActiveRoster(gameId),
    getGameEvents(gameId),
    getGameMinutes(gameId),
    getSessionUser(),
  ]);

  const statEvents: StatEvent[] = events;
  const lines = playerStatLines(statEvents);
  const homePlayers = roster.filter((r) => r.team_id === game.home_team_id);
  const awayPlayers = roster.filter((r) => r.team_id === game.away_team_id);

  const homeTotal = teamStatLine(statEvents, game.home_team_id).points;
  const awayTotal = teamStatLine(statEvents, game.away_team_id).points;

  // Quarter line score from events.
  const periodScores = DISPLAY_PERIODS.map((period) => {
    let h = 0, a = 0;
    for (const e of statEvents) {
      if (e.voided || e.period !== period) continue;
      const v = pointValue(e.event_type);
      if (e.team_id === game.home_team_id) h += v;
      else if (e.team_id === game.away_team_id) a += v;
    }
    return { period, h, a };
  }).filter((p) => p.h > 0 || p.a > 0 || ["Q1", "Q2", "Q3", "Q4"].includes(p.period));

  const isAdmin = user?.role === "admin";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Box Score"
        subtitle={`${fmtDate(game.game_date)} · ${game.status === "final" ? "Final" : "In progress"}`}
      />

      {/* Line score */}
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-center text-sm">
          <thead className="text-muted">
            <tr className="border-b border-border">
              <th className="px-3 py-2 text-left font-medium">Team</th>
              {periodScores.map((p) => <th key={p.period} className="px-3 py-2 font-medium">{p.period}</th>)}
              <th className="px-3 py-2 font-medium">Final</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-border/50">
              <td className="px-3 py-2 text-left font-medium">{game.away_team_name}</td>
              {periodScores.map((p) => <td key={p.period} className="px-3 py-2 tabular-nums">{p.a}</td>)}
              <td className="px-3 py-2 font-bold tabular-nums">{awayTotal}</td>
            </tr>
            <tr>
              <td className="px-3 py-2 text-left font-medium">{game.home_team_name}</td>
              {periodScores.map((p) => <td key={p.period} className="px-3 py-2 tabular-nums">{p.h}</td>)}
              <td className="px-3 py-2 font-bold tabular-nums">{homeTotal}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <TeamTable teamName={game.away_team_name} players={awayPlayers} lines={lines} minutes={minutes} />
      <TeamTable teamName={game.home_team_name} players={homePlayers} lines={lines} minutes={minutes} />

      {isAdmin && (
        <>
          <MinutesEditor gameId={gameId} roster={roster} initial={Object.fromEntries(minutes)} />
          <form action={reopenGame.bind(null, gameId)}>
            <SubmitButton variant="danger" pendingText="Reopening…">Edit game (reopen scoring)</SubmitButton>
          </form>
        </>
      )}
    </div>
  );
}

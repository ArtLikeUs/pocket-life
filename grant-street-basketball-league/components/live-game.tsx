"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  scoreboard, playerStatLines, nextUndoTarget, nextRedoTarget,
} from "@/lib/stats/engine";
import {
  SHOOTING_ACTIONS, OTHER_ACTIONS, EVENT_LABELS, PERIODS, PERIOD_LABELS,
} from "@/lib/stats/types";
import type { StatEvent, EventType, GamePeriod } from "@/lib/stats/types";
import type { RosterEntry } from "@/lib/db/live";

interface TeamInfo { id: string; name: string; color: string }
interface EventRow extends StatEvent { game_clock: string | null; created_at: string }

const SELECT_COLS = "id, player_id, team_id, event_type, period, voided, seq, game_clock, created_at";

export function LiveGame({
  gameId, home, away, roster, initialEvents, userId,
}: {
  gameId: string;
  home: TeamInfo;
  away: TeamInfo;
  roster: RosterEntry[];
  initialEvents: EventRow[];
  userId: string;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [events, setEvents] = useState<EventRow[]>(initialEvents);
  const [selected, setSelected] = useState<string | null>(null);
  const [period, setPeriod] = useState<GamePeriod>(
    () => [...initialEvents].reverse().find((e) => !e.voided)?.period ?? "Q1",
  );
  const [clock, setClock] = useState("");
  const [busy, setBusy] = useState(false);
  const [ending, setEnding] = useState(false);

  const nameOf = useMemo(
    () => new Map(roster.map((r) => [r.player_id, `${r.name} (#${r.jersey_number})`])),
    [roster],
  );
  const teamOf = useMemo(() => new Map(roster.map((r) => [r.player_id, r.team_id])), [roster]);

  const refetch = useCallback(async () => {
    const { data } = await supabase
      .from("game_events").select(SELECT_COLS).eq("game_id", gameId).order("seq", { ascending: true });
    if (data) setEvents(data as EventRow[]);
  }, [supabase, gameId]);

  // Realtime: keep the feed live for every connected client.
  useEffect(() => {
    const channel = supabase
      .channel(`game-${gameId}`)
      .on("postgres_changes",
        { event: "*", schema: "public", table: "game_events", filter: `game_id=eq.${gameId}` },
        () => { void refetch(); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [supabase, gameId, refetch]);

  const scores = useMemo(() => scoreboard(events), [events]);
  const lines = useMemo(() => playerStatLines(events), [events]);

  const record = useCallback(async (type: EventType) => {
    if (!selected || busy) return;
    setBusy(true);
    const { data, error } = await supabase.from("game_events").insert({
      game_id: gameId,
      team_id: teamOf.get(selected)!,
      player_id: selected,
      event_type: type,
      period,
      game_clock: clock || null,
      created_by: userId,
    }).select(SELECT_COLS).single();
    if (!error && data) setEvents((prev) => [...prev, data as EventRow]);
    setBusy(false);
  }, [selected, busy, supabase, gameId, teamOf, period, clock, userId]);

  const undo = useCallback(async () => {
    const target = nextUndoTarget(events);
    if (!target) return;
    await supabase.from("game_events").update({ voided: true }).eq("id", target.id);
    setEvents((prev) => prev.map((e) => (e.id === target.id ? { ...e, voided: true } : e)));
  }, [events, supabase]);

  const redo = useCallback(async () => {
    const target = nextRedoTarget(events);
    if (!target) return;
    await supabase.from("game_events").update({ voided: false }).eq("id", target.id);
    setEvents((prev) => prev.map((e) => (e.id === target.id ? { ...e, voided: false } : e)));
  }, [events, supabase]);

  const endGame = useCallback(async () => {
    setEnding(true);
    await supabase.from("games").update({ status: "final" }).eq("id", gameId);
    router.push(`/games/${gameId}/box-score`);
  }, [supabase, gameId, router]);

  const feed = useMemo(
    () => events.filter((e) => !e.voided).slice().reverse(),
    [events],
  );

  const renderColumn = (team: TeamInfo) => {
    const players = roster.filter((r) => r.team_id === team.id);
    return (
      <div className="flex-1">
        <div className="mb-1 truncate text-center text-xs font-semibold uppercase tracking-wide text-muted">
          {team.name}
        </div>
        <div className="grid grid-cols-2 gap-1 sm:grid-cols-1">
          {players.map((p) => {
            const pts = lines.get(p.player_id)?.points ?? 0;
            const active = selected === p.player_id;
            return (
              <button key={p.player_id}
                onClick={() => setSelected(active ? null : p.player_id)}
                className={`touch-btn flex items-center justify-between rounded-lg border px-2 py-2 text-left text-sm ${
                  active ? "border-accent bg-accent/15" : "border-border bg-surface"}`}>
                <span className="truncate">
                  <span className="font-mono text-xs text-muted">#{p.jersey_number}</span>{" "}
                  <span className="font-medium">{p.name}</span>
                </span>
                <span className="ml-1 font-mono text-xs text-muted">{pts}</span>
              </button>
            );
          })}
          {players.length === 0 && <p className="py-3 text-center text-xs text-muted">No active players</p>}
        </div>
      </div>
    );
  };

  const StatBtn = ({ type }: { type: EventType }) => (
    <button onClick={() => record(type)} disabled={!selected || busy}
      className="touch-btn rounded-lg bg-surface-2 py-3 text-sm font-semibold disabled:opacity-40 active:bg-accent active:text-accent-fg">
      {EVENT_LABELS[type]}
    </button>
  );

  return (
    <div className="space-y-3">
      {/* Scoreboard */}
      <div className="sticky top-0 z-10 grid grid-cols-3 items-center rounded-xl border border-border bg-surface px-3 py-2">
        <div className="text-center">
          <div className="truncate text-xs text-muted">{away.name}</div>
          <div className="font-mono text-3xl font-bold">{scores[away.id] ?? 0}</div>
        </div>
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-wide text-muted">Period</div>
          <div className="font-bold text-accent">{PERIOD_LABELS[period]}</div>
        </div>
        <div className="text-center">
          <div className="truncate text-xs text-muted">{home.name}</div>
          <div className="font-mono text-3xl font-bold">{scores[home.id] ?? 0}</div>
        </div>
      </div>

      {/* Period + clock */}
      <div className="flex flex-wrap items-center gap-1.5">
        {PERIODS.map((p) => (
          <button key={p} onClick={() => setPeriod(p)}
            className={`touch-btn rounded-md px-2.5 py-1.5 text-xs font-semibold ${
              period === p ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted"}`}>
            {PERIOD_LABELS[p]}
          </button>
        ))}
        <input value={clock} onChange={(e) => setClock(e.target.value)} placeholder="clock"
          inputMode="numeric"
          className="ml-auto w-20 rounded-md border border-border bg-surface-2 px-2 py-1.5 text-center text-xs" />
      </div>

      {/* Rosters */}
      <div className="flex gap-2">
        {renderColumn(away)}
        {renderColumn(home)}
      </div>

      {/* Stat entry */}
      <div className="rounded-xl border border-border bg-surface p-3">
        <div className="mb-2 text-center text-sm">
          {selected
            ? <>Recording for <span className="font-semibold text-accent">{nameOf.get(selected)}</span></>
            : <span className="text-muted">Tap a player to record a stat</span>}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {SHOOTING_ACTIONS.map((t) => <StatBtn key={t} type={t} />)}
        </div>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {OTHER_ACTIONS.map((t) => <StatBtn key={t} type={t} />)}
        </div>
        <div className="mt-2 flex gap-1.5">
          <button onClick={undo} disabled={!nextUndoTarget(events)}
            className="touch-btn flex-1 rounded-lg border border-border py-2 text-sm font-semibold disabled:opacity-40">
            ↶ Undo
          </button>
          <button onClick={redo} disabled={!nextRedoTarget(events)}
            className="touch-btn flex-1 rounded-lg border border-border py-2 text-sm font-semibold disabled:opacity-40">
            ↷ Redo
          </button>
        </div>
      </div>

      {/* Live feed */}
      <div className="rounded-xl border border-border bg-surface">
        <div className="border-b border-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted">
          Play-by-play
        </div>
        <ul className="max-h-64 divide-y divide-border/60 overflow-y-auto text-sm">
          {feed.length === 0 && <li className="px-3 py-4 text-center text-muted">No plays yet.</li>}
          {feed.map((e) => (
            <li key={e.id} className="flex items-center gap-2 px-3 py-2">
              <span className="font-mono text-xs text-muted">{PERIOD_LABELS[e.period]}{e.game_clock ? ` ${e.game_clock}` : ""}</span>
              <span className="flex-1">{nameOf.get(e.player_id) ?? "—"}</span>
              <span className="font-medium text-accent">{EVENT_LABELS[e.event_type]}</span>
            </li>
          ))}
        </ul>
      </div>

      <button onClick={endGame} disabled={ending}
        className="touch-btn w-full rounded-lg border border-bad/40 py-3 text-sm font-semibold text-bad disabled:opacity-50">
        {ending ? "Finalizing…" : "End game & view box score"}
      </button>
    </div>
  );
}

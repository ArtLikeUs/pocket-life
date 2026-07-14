/**
 * Pure statistics engine. THE single derivation path used by the live
 * interface, box scores, season totals, standings, and analytics.
 *
 * Everything is computed from the immutable event log. Voided events (undo)
 * contribute nothing, so undo/redo and edit/delete "just work" — recompute
 * and every downstream number is consistent.
 */
import {
  type StatEvent,
  type StatLine,
  type EventType,
  EMPTY_STAT_LINE,
} from "./types";

/** Points a single made-scoring event is worth. */
export function pointValue(type: EventType): number {
  switch (type) {
    case "made_2": return 2;
    case "made_3": return 3;
    case "made_ft": return 1;
    default: return 0;
  }
}

/**
 * The per-stat deltas a single event contributes. Mirrors the PRD's
 * possession-based rules (e.g. Made 3 -> points, fgm, fga, 3pm, 3pa).
 */
export function eventDeltas(type: EventType): Partial<StatLine> {
  switch (type) {
    case "made_2":    return { points: 2, fgm: 1, fga: 1 };
    case "missed_2":  return { fga: 1 };
    case "made_3":    return { points: 3, fgm: 1, fga: 1, three_pm: 1, three_pa: 1 };
    case "missed_3":  return { fga: 1, three_pa: 1 };
    case "made_ft":   return { points: 1, ftm: 1, fta: 1 };
    case "missed_ft": return { fta: 1 };
    case "rebound":   return { reb: 1 };
    case "assist":    return { ast: 1 };
    case "steal":     return { stl: 1 };
    case "block":     return { blk: 1 };
    case "turnover":  return { tov: 1 };
    case "foul":      return { pf: 1 };
  }
}

function addInto(target: StatLine, deltas: Partial<StatLine>): void {
  for (const key of Object.keys(deltas) as (keyof StatLine)[]) {
    target[key] += deltas[key] ?? 0;
  }
}

/** Only events that actually count toward statistics. */
export function isLive(event: StatEvent): boolean {
  return !event.voided;
}

/** Aggregate a set of events into one stat line. */
export function statLineFromEvents(events: StatEvent[]): StatLine {
  const line: StatLine = { ...EMPTY_STAT_LINE };
  for (const e of events) {
    if (!isLive(e)) continue;
    addInto(line, eventDeltas(e.event_type));
  }
  return line;
}

/** Per-player stat lines, keyed by player_id. */
export function playerStatLines(events: StatEvent[]): Map<string, StatLine> {
  const byPlayer = new Map<string, StatLine>();
  for (const e of events) {
    if (!isLive(e)) continue;
    let line = byPlayer.get(e.player_id);
    if (!line) {
      line = { ...EMPTY_STAT_LINE };
      byPlayer.set(e.player_id, line);
    }
    addInto(line, eventDeltas(e.event_type));
  }
  return byPlayer;
}

/** Team score (or full team stat line) from events. */
export function teamScore(events: StatEvent[], teamId: string): number {
  let pts = 0;
  for (const e of events) {
    if (!isLive(e) || e.team_id !== teamId) continue;
    pts += pointValue(e.event_type);
  }
  return pts;
}

export function teamStatLine(events: StatEvent[], teamId: string): StatLine {
  return statLineFromEvents(events.filter((e) => e.team_id === teamId));
}

/** Both team scores as a { [teamId]: points } map. */
export function scoreboard(events: StatEvent[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of events) {
    if (!isLive(e)) continue;
    out[e.team_id] = (out[e.team_id] ?? 0) + pointValue(e.event_type);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Undo / redo operate on EVENTS (by sequence), never on raw totals.
// ---------------------------------------------------------------------------

/** The next non-voided event that undo would remove (highest seq). */
export function nextUndoTarget(events: StatEvent[]): StatEvent | null {
  return events
    .filter((e) => !e.voided)
    .reduce<StatEvent | null>((best, e) => (!best || e.seq > best.seq ? e : best), null);
}

/** The next voided event that redo would restore (lowest seq among voided). */
export function nextRedoTarget(events: StatEvent[]): StatEvent | null {
  return events
    .filter((e) => e.voided)
    .reduce<StatEvent | null>((best, e) => (!best || e.seq < best.seq ? e : best), null);
}

// ---------------------------------------------------------------------------
// Advanced metrics — accepted basketball formulas. Null when undefined.
// ---------------------------------------------------------------------------

export function pct(made: number, attempts: number): number | null {
  return attempts > 0 ? made / attempts : null;
}

export function effectiveFgPct(line: StatLine): number | null {
  return line.fga > 0 ? (line.fgm + 0.5 * line.three_pm) / line.fga : null;
}

/** True Shooting %: PTS / (2 * (FGA + 0.44 * FTA)). */
export function trueShootingPct(line: StatLine): number | null {
  const denom = 2 * (line.fga + 0.44 * line.fta);
  return denom > 0 ? line.points / denom : null;
}

export interface Percentages {
  fg_pct: number | null;
  three_pct: number | null;
  ft_pct: number | null;
  efg_pct: number | null;
  ts_pct: number | null;
}

export function shootingPercentages(line: StatLine): Percentages {
  return {
    fg_pct: pct(line.fgm, line.fga),
    three_pct: pct(line.three_pm, line.three_pa),
    ft_pct: pct(line.ftm, line.fta),
    efg_pct: effectiveFgPct(line),
    ts_pct: trueShootingPct(line),
  };
}

import { describe, it, expect } from "vitest";
import {
  pointValue,
  eventDeltas,
  statLineFromEvents,
  playerStatLines,
  teamScore,
  scoreboard,
  nextUndoTarget,
  nextRedoTarget,
  shootingPercentages,
  trueShootingPct,
  effectiveFgPct,
} from "./engine";
import type { StatEvent, EventType } from "./types";

let seq = 0;
function ev(
  event_type: EventType,
  opts: Partial<StatEvent> = {},
): StatEvent {
  seq += 1;
  return {
    id: `e${seq}`,
    player_id: opts.player_id ?? "p1",
    team_id: opts.team_id ?? "home",
    event_type,
    period: opts.period ?? "Q1",
    voided: opts.voided ?? false,
    seq: opts.seq ?? seq,
  };
}

describe("pointValue", () => {
  it("scores made shots and nothing else", () => {
    expect(pointValue("made_2")).toBe(2);
    expect(pointValue("made_3")).toBe(3);
    expect(pointValue("made_ft")).toBe(1);
    expect(pointValue("missed_2")).toBe(0);
    expect(pointValue("rebound")).toBe(0);
  });
});

describe("eventDeltas — possession-based rules from the PRD", () => {
  it("Made 3 updates points, fgm, fga, 3pm, 3pa", () => {
    expect(eventDeltas("made_3")).toEqual({
      points: 3, fgm: 1, fga: 1, three_pm: 1, three_pa: 1,
    });
  });
  it("Missed 3 updates only fga and 3pa", () => {
    expect(eventDeltas("missed_3")).toEqual({ fga: 1, three_pa: 1 });
  });
  it("Made FT updates points, ftm, fta", () => {
    expect(eventDeltas("made_ft")).toEqual({ points: 1, ftm: 1, fta: 1 });
  });
  it("Missed FT updates only fta", () => {
    expect(eventDeltas("missed_ft")).toEqual({ fta: 1 });
  });
  it("Made 2 updates points, fgm, fga (not threes)", () => {
    expect(eventDeltas("made_2")).toEqual({ points: 2, fgm: 1, fga: 1 });
  });
});

describe("statLineFromEvents", () => {
  it("aggregates a full stat line", () => {
    const events = [
      ev("made_3"), ev("missed_2"), ev("made_ft"), ev("missed_ft"),
      ev("rebound"), ev("assist"), ev("steal"), ev("block"),
      ev("turnover"), ev("foul"),
    ];
    const line = statLineFromEvents(events);
    expect(line).toEqual({
      points: 4, fgm: 1, fga: 2, three_pm: 1, three_pa: 1, ftm: 1, fta: 2,
      reb: 1, ast: 1, stl: 1, blk: 1, tov: 1, pf: 1,
    });
  });

  it("ignores voided events (undo/delete recalculation)", () => {
    const withVoid = [ev("made_3"), ev("made_3", { voided: true })];
    expect(statLineFromEvents(withVoid).points).toBe(3);
    // Re-including the voided event recomputes cleanly to 6.
    const bothLive = withVoid.map((e) => ({ ...e, voided: false }));
    expect(statLineFromEvents(bothLive).points).toBe(6);
  });
});

describe("playerStatLines & scoreboard", () => {
  it("splits stats per player and points per team", () => {
    const events = [
      ev("made_3", { player_id: "a", team_id: "home" }),
      ev("made_2", { player_id: "b", team_id: "home" }),
      ev("made_2", { player_id: "c", team_id: "away" }),
      ev("missed_2", { player_id: "c", team_id: "away" }),
    ];
    const lines = playerStatLines(events);
    expect(lines.get("a")!.points).toBe(3);
    expect(lines.get("b")!.points).toBe(2);
    expect(lines.get("c")!).toMatchObject({ points: 2, fga: 2, fgm: 1 });

    expect(teamScore(events, "home")).toBe(5);
    expect(teamScore(events, "away")).toBe(2);
    expect(scoreboard(events)).toEqual({ home: 5, away: 2 });
  });
});

describe("undo / redo operate on events by sequence", () => {
  it("undo targets the latest live event; redo the earliest voided", () => {
    const events = [
      ev("made_2", { seq: 1 }),
      ev("rebound", { seq: 2 }),
      ev("made_3", { seq: 3 }),
    ];
    // Latest live event is seq 3.
    expect(nextUndoTarget(events)!.seq).toBe(3);

    // After voiding seq 3, undo now targets seq 2; redo restores seq 3.
    events[2].voided = true;
    expect(nextUndoTarget(events)!.seq).toBe(2);
    expect(nextRedoTarget(events)!.seq).toBe(3);
  });

  it("returns null when there is nothing to undo/redo", () => {
    expect(nextUndoTarget([])).toBeNull();
    expect(nextRedoTarget([ev("made_2")])).toBeNull();
  });
});

describe("advanced metrics use accepted formulas", () => {
  it("eFG% weights made threes higher: (FGM + 0.5*3PM) / FGA", () => {
    // made2 + made3 -> FGM=2, 3PM=1, FGA=2 -> (2 + 0.5) / 2 = 1.25
    const line = statLineFromEvents([ev("made_2"), ev("made_3")]);
    expect(effectiveFgPct(line)).toBeCloseTo(1.25, 5);
    // Pure two-point shooting: 1 make of 2 -> 0.5
    const twos = statLineFromEvents([ev("made_2"), ev("missed_2")]);
    expect(effectiveFgPct(twos)).toBeCloseTo(0.5, 5);
  });

  it("TS% = PTS / (2 * (FGA + 0.44 * FTA))", () => {
    const line = statLineFromEvents([
      ev("made_2"), ev("missed_3"), ev("made_ft"), ev("made_ft"),
    ]);
    // points=4, fga=2, fta=2 -> 4 / (2*(2 + 0.88)) = 4 / 5.76
    expect(trueShootingPct(line)).toBeCloseTo(4 / 5.76, 5);
  });

  it("percentages are null when there are no attempts", () => {
    const p = shootingPercentages(statLineFromEvents([ev("rebound")]));
    expect(p.fg_pct).toBeNull();
    expect(p.three_pct).toBeNull();
    expect(p.ft_pct).toBeNull();
    expect(p.ts_pct).toBeNull();
  });

  it("FG% reflects made / attempts", () => {
    const line = statLineFromEvents([ev("made_2"), ev("missed_2"), ev("made_3"), ev("missed_3")]);
    // fgm=2, fga=4
    expect(shootingPercentages(line).fg_pct).toBeCloseTo(0.5, 5);
  });
});

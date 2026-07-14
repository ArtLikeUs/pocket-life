import type { EventType, GamePeriod } from "@/lib/database.types";

export type { EventType, GamePeriod };

/** The minimal shape the stat engine needs from a game event. */
export interface StatEvent {
  id: string;
  player_id: string;
  team_id: string;
  event_type: EventType;
  period: GamePeriod;
  voided: boolean;
  seq: number;
}

/** A fully derived box-score stat line. */
export interface StatLine {
  points: number;
  fgm: number; fga: number;
  three_pm: number; three_pa: number;
  ftm: number; fta: number;
  reb: number; ast: number; stl: number; blk: number; tov: number; pf: number;
}

export const EMPTY_STAT_LINE: Readonly<StatLine> = Object.freeze({
  points: 0, fgm: 0, fga: 0, three_pm: 0, three_pa: 0, ftm: 0, fta: 0,
  reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0,
});

/** Ordered list of every recordable action, for building the stat-entry UI. */
export const SHOOTING_ACTIONS: EventType[] = [
  "made_2", "missed_2", "made_3", "missed_3", "made_ft", "missed_ft",
];
export const OTHER_ACTIONS: EventType[] = [
  "rebound", "assist", "steal", "block", "turnover", "foul",
];

export const EVENT_LABELS: Record<EventType, string> = {
  made_2: "Made 2", missed_2: "Missed 2",
  made_3: "Made 3", missed_3: "Missed 3",
  made_ft: "Made FT", missed_ft: "Missed FT",
  rebound: "Rebound", assist: "Assist", steal: "Steal",
  block: "Block", turnover: "Turnover", foul: "Foul",
};

export const PERIODS: GamePeriod[] = ["Q1", "Q2", "Q3", "Q4", "OT1", "OT2"];
export const PERIOD_LABELS: Record<GamePeriod, string> = {
  Q1: "Q1", Q2: "Q2", Q3: "Q3", Q4: "Q4", OT1: "OT1", OT2: "OT2",
};

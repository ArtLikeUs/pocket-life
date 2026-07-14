/**
 * Hand-written to match supabase/migrations. Regenerate with the Supabase CLI
 * once linked:  `supabase gen types typescript --linked > lib/database.types.ts`
 */
export type UserRole = "admin" | "viewer";
export type GameStatus = "scheduled" | "live" | "final";
export type GamePeriod = "Q1" | "Q2" | "Q3" | "Q4" | "OT1" | "OT2";
export type EventType =
  | "made_2" | "missed_2" | "made_3" | "missed_3" | "made_ft" | "missed_ft"
  | "rebound" | "assist" | "steal" | "block" | "turnover" | "foul";

type Timestamped = { created_at: string };

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; role: UserRole; display_name: string | null } & Timestamped;
        Insert: { id: string; role?: UserRole; display_name?: string | null };
        Update: { role?: UserRole; display_name?: string | null };
        Relationships: [];
      };
      leagues: {
        Row: { id: string; name: string; season: string | null } & Timestamped;
        Insert: { id?: string; name: string; season?: string | null };
        Update: { name?: string; season?: string | null };
        Relationships: [];
      };
      teams: {
        Row: {
          id: string; league_id: string; name: string; logo_url: string | null;
          primary_color: string; secondary_color: string; coach: string | null;
        } & Timestamped;
        Insert: {
          id?: string; league_id: string; name: string; logo_url?: string | null;
          primary_color?: string; secondary_color?: string; coach?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["teams"]["Insert"]>;
        Relationships: [];
      };
      players: {
        Row: {
          id: string; team_id: string; name: string; jersey_number: number;
          position: string | null; height: string | null; weight: string | null;
          photo_url: string | null;
        } & Timestamped;
        Insert: {
          id?: string; team_id: string; name: string; jersey_number: number;
          position?: string | null; height?: string | null; weight?: string | null;
          photo_url?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["players"]["Insert"]>;
        Relationships: [];
      };
      games: {
        Row: {
          id: string; league_id: string; home_team_id: string; away_team_id: string;
          game_date: string; game_time: string | null; location: string | null;
          status: GameStatus;
        } & Timestamped;
        Insert: {
          id?: string; league_id: string; home_team_id: string; away_team_id: string;
          game_date: string; game_time?: string | null; location?: string | null;
          status?: GameStatus;
        };
        Update: Partial<Database["public"]["Tables"]["games"]["Insert"]>;
        Relationships: [];
      };
      game_rosters: {
        Row: {
          game_id: string; player_id: string; team_id: string;
          is_active: boolean; is_starter: boolean;
        };
        Insert: {
          game_id: string; player_id: string; team_id: string;
          is_active?: boolean; is_starter?: boolean;
        };
        Update: { is_active?: boolean; is_starter?: boolean };
        Relationships: [];
      };
      game_events: {
        Row: {
          id: string; game_id: string; team_id: string; player_id: string;
          event_type: EventType; point_value: number; period: GamePeriod;
          game_clock: string | null; seq: number; voided: boolean;
          created_by: string | null;
        } & Timestamped;
        Insert: {
          id?: string; game_id: string; team_id: string; player_id: string;
          event_type: EventType; period: GamePeriod; game_clock?: string | null;
          seq?: number; voided?: boolean; created_by?: string | null;
        };
        Update: {
          event_type?: EventType; period?: GamePeriod; game_clock?: string | null;
          voided?: boolean;
        };
        Relationships: [];
      };
      player_minutes: {
        Row: { game_id: string; player_id: string; minutes: number };
        Insert: { game_id: string; player_id: string; minutes?: number };
        Update: { minutes?: number };
        Relationships: [];
      };
    };
    Views: {
      player_game_stats: { Row: PlayerGameStatsRow; Relationships: [] };
      team_game_stats: { Row: TeamGameStatsRow; Relationships: [] };
      player_season_totals: { Row: PlayerSeasonTotalsRow; Relationships: [] };
      standings: { Row: StandingsRow; Relationships: [] };
      league_leaders: { Row: PlayerSeasonTotalsRow & { team_name: string }; Relationships: [] };
    };
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: {
      user_role: UserRole;
      game_status: GameStatus;
      game_period: GamePeriod;
      event_type: EventType;
    };
    CompositeTypes: Record<string, never>;
  };
}

export interface PlayerGameStatsRow {
  game_id: string; team_id: string; player_id: string; is_starter: boolean;
  minutes: number; points: number; fgm: number; fga: number;
  three_pm: number; three_pa: number; ftm: number; fta: number;
  reb: number; ast: number; stl: number; blk: number; tov: number; pf: number;
}
export interface TeamGameStatsRow {
  game_id: string; team_id: string; points: number; fgm: number; fga: number;
  three_pm: number; three_pa: number; ftm: number; fta: number;
  reb: number; ast: number; stl: number; blk: number; tov: number; pf: number;
}
export interface PlayerSeasonTotalsRow {
  player_id: string; team_id: string; name: string; jersey_number: number;
  games_played: number; points: number; reb: number; ast: number; stl: number;
  blk: number; tov: number; pf: number; minutes: number;
  fgm: number; fga: number; three_pm: number; three_pa: number; ftm: number; fta: number;
  ppg: number | null; rpg: number | null; apg: number | null;
  fg_pct: number | null; three_pct: number | null; ft_pct: number | null;
  efg_pct: number | null; ts_pct: number | null;
}
export interface StandingsRow {
  league_id: string; team_id: string; name: string; games: number;
  wins: number; losses: number; points_for: number; points_against: number;
  point_diff: number; win_pct: number | null;
}

"use client";

import { useActionState } from "react";
import { Field, Input, Select } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import type { GameFormState } from "@/app/(app)/admin/schedule/actions";
import type { Game } from "@/lib/db/games";

const initial: GameFormState = { error: null };

export function GameForm({
  action, game, teams, submitLabel,
}: {
  action: (state: GameFormState, formData: FormData) => Promise<GameFormState>;
  game?: Game;
  teams: { id: string; name: string }[];
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initial);

  return (
    <form action={formAction} className="max-w-lg space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Away team" htmlFor="away_team_id">
          <Select id="away_team_id" name="away_team_id" defaultValue={game?.away_team_id ?? ""} required>
            <option value="" disabled>Select…</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </Field>
        <Field label="Home team" htmlFor="home_team_id">
          <Select id="home_team_id" name="home_team_id" defaultValue={game?.home_team_id ?? ""} required>
            <option value="" disabled>Select…</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Date" htmlFor="game_date">
          <Input id="game_date" name="game_date" type="date" defaultValue={game?.game_date} required />
        </Field>
        <Field label="Time (optional)" htmlFor="game_time">
          <Input id="game_time" name="game_time" type="time" defaultValue={game?.game_time ?? ""} />
        </Field>
      </div>

      <Field label="Location (optional)" htmlFor="location">
        <Input id="location" name="location" defaultValue={game?.location ?? ""} maxLength={80} />
      </Field>

      <Field label="Status" htmlFor="status">
        <Select id="status" name="status" defaultValue={game?.status ?? "scheduled"}>
          <option value="scheduled">Scheduled</option>
          <option value="live">Live</option>
          <option value="final">Final</option>
        </Select>
      </Field>

      {state.error && (
        <p className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{state.error}</p>
      )}
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}

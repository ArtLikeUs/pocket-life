"use client";

import { useActionState } from "react";
import { Field, Input, Select } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { ImageUpload } from "@/components/image-upload";
import type { PlayerFormState } from "@/app/(app)/admin/players/actions";
import type { Player } from "@/lib/db/players";

const initial: PlayerFormState = { error: null };

export function PlayerForm({
  action, player, teams, defaultTeamId, submitLabel,
}: {
  action: (state: PlayerFormState, formData: FormData) => Promise<PlayerFormState>;
  player?: Player;
  teams: { id: string; name: string }[];
  defaultTeamId?: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initial);

  return (
    <form action={formAction} className="max-w-lg space-y-5">
      <Field label="Player photo">
        <ImageUpload bucket="player-photos" name="photo_url" currentUrl={player?.photo_url}
          label="Upload photo" shape="circle" />
      </Field>

      <Field label="Team" htmlFor="team_id">
        <Select id="team_id" name="team_id" defaultValue={player?.team_id ?? defaultTeamId ?? ""} required>
          <option value="" disabled>Select a team…</option>
          {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </Select>
      </Field>

      <div className="grid grid-cols-[1fr_120px] gap-4">
        <Field label="Name" htmlFor="name">
          <Input id="name" name="name" defaultValue={player?.name} required maxLength={60} />
        </Field>
        <Field label="Jersey #" htmlFor="jersey_number">
          <Input id="jersey_number" name="jersey_number" type="number" min={0} max={99}
            defaultValue={player?.jersey_number} required />
        </Field>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Field label="Position" htmlFor="position">
          <Input id="position" name="position" defaultValue={player?.position ?? ""}
            placeholder="G / F / C" maxLength={20} />
        </Field>
        <Field label="Height" htmlFor="height">
          <Input id="height" name="height" defaultValue={player?.height ?? ""}
            placeholder={`6'2"`} maxLength={10} />
        </Field>
        <Field label="Weight" htmlFor="weight">
          <Input id="weight" name="weight" defaultValue={player?.weight ?? ""}
            placeholder="185" maxLength={10} />
        </Field>
      </div>

      {state.error && (
        <p className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{state.error}</p>
      )}
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}

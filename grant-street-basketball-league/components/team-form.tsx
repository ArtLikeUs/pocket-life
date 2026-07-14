"use client";

import { useActionState } from "react";
import { Field, Input } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { ImageUpload } from "@/components/image-upload";
import type { TeamFormState } from "@/app/(app)/admin/teams/actions";
import type { Team } from "@/lib/db/teams";

const initial: TeamFormState = { error: null };

export function TeamForm({
  action, team, submitLabel,
}: {
  action: (state: TeamFormState, formData: FormData) => Promise<TeamFormState>;
  team?: Team;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initial);

  return (
    <form action={formAction} className="max-w-lg space-y-5">
      <Field label="Team logo">
        <ImageUpload bucket="team-logos" name="logo_url" currentUrl={team?.logo_url} label="Upload logo" />
      </Field>

      <Field label="Team name" htmlFor="name">
        <Input id="name" name="name" defaultValue={team?.name} required maxLength={60} />
      </Field>

      <Field label="Coach (optional)" htmlFor="coach">
        <Input id="coach" name="coach" defaultValue={team?.coach ?? ""} maxLength={60} />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Primary color" htmlFor="primary_color">
          <input
            id="primary_color" name="primary_color" type="color"
            defaultValue={team?.primary_color ?? "#ff7a1a"}
            className="h-11 w-full rounded-lg border border-border bg-surface-2"
          />
        </Field>
        <Field label="Secondary color" htmlFor="secondary_color">
          <input
            id="secondary_color" name="secondary_color" type="color"
            defaultValue={team?.secondary_color ?? "#14181d"}
            className="h-11 w-full rounded-lg border border-border bg-surface-2"
          />
        </Field>
      </div>

      {state.error && (
        <p className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{state.error}</p>
      )}
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}

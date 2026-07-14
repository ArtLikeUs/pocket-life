import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getTeam } from "@/lib/db/teams";
import { PageHeader, Card } from "@/components/ui";
import { TeamForm } from "@/components/team-form";
import { SubmitButton } from "@/components/submit-button";
import { updateTeam, deleteTeam } from "../actions";

export const dynamic = "force-dynamic";

export default async function EditTeamPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  await requireAdmin();
  const { teamId } = await params;
  const team = await getTeam(teamId);
  if (!team) notFound();

  return (
    <div className="space-y-8">
      <PageHeader title={`Edit ${team.name}`} />
      <TeamForm action={updateTeam.bind(null, teamId)} team={team} submitLabel="Save changes" />

      <Card className="max-w-lg border-bad/30">
        <h2 className="text-sm font-semibold text-bad">Danger zone</h2>
        <p className="mt-1 text-sm text-muted">
          Deleting a team removes its players and game records. This cannot be undone.
        </p>
        <form action={deleteTeam} className="mt-3">
          <input type="hidden" name="teamId" value={teamId} />
          <SubmitButton variant="danger" pendingText="Deleting…">Delete team</SubmitButton>
        </form>
      </Card>
    </div>
  );
}

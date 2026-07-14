import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { TeamForm } from "@/components/team-form";
import { createTeam } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewTeamPage() {
  await requireAdmin();
  return (
    <div>
      <PageHeader title="New team" />
      <TeamForm action={createTeam} submitLabel="Create team" />
    </div>
  );
}

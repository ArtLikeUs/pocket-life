import { requireAdmin } from "@/lib/auth";
import { getTeams } from "@/lib/db/teams";
import { PageHeader, EmptyState, LinkButton } from "@/components/ui";
import { PlayerForm } from "@/components/player-form";
import { createPlayer } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewPlayerPage({
  searchParams,
}: {
  searchParams: Promise<{ team?: string }>;
}) {
  await requireAdmin();
  const teams = await getTeams();
  const { team } = await searchParams;

  if (teams.length === 0) {
    return (
      <div>
        <PageHeader title="New player" />
        <EmptyState>
          Create a team first.<div className="mt-3"><LinkButton href="/admin/teams/new">+ New team</LinkButton></div>
        </EmptyState>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="New player" />
      <PlayerForm action={createPlayer} teams={teams} defaultTeamId={team} submitLabel="Add player" />
    </div>
  );
}

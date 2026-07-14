import { requireAdmin } from "@/lib/auth";
import { getTeams } from "@/lib/db/teams";
import { PageHeader, EmptyState, LinkButton } from "@/components/ui";
import { GameForm } from "@/components/game-form";
import { createGame } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewGamePage() {
  await requireAdmin();
  const teams = await getTeams();

  if (teams.length < 2) {
    return (
      <div>
        <PageHeader title="New game" />
        <EmptyState>
          You need at least two teams to schedule a game.
          <div className="mt-3"><LinkButton href="/admin/teams/new">+ New team</LinkButton></div>
        </EmptyState>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="New game" />
      <GameForm action={createGame} teams={teams} submitLabel="Schedule game" />
    </div>
  );
}

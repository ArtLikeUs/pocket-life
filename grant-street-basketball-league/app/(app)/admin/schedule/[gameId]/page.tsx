import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getGame } from "@/lib/db/games";
import { getTeams } from "@/lib/db/teams";
import { PageHeader, Card } from "@/components/ui";
import { GameForm } from "@/components/game-form";
import { SubmitButton } from "@/components/submit-button";
import { updateGame, deleteGame } from "../actions";

export const dynamic = "force-dynamic";

export default async function EditGamePage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  await requireAdmin();
  const { gameId } = await params;
  const [game, teams] = await Promise.all([getGame(gameId), getTeams()]);
  if (!game) notFound();

  return (
    <div className="space-y-8">
      <PageHeader title={`Edit: ${game.away_team_name} @ ${game.home_team_name}`} />
      <GameForm action={updateGame.bind(null, gameId)} game={game} teams={teams} submitLabel="Save changes" />

      <Card className="max-w-lg border-bad/30">
        <h2 className="text-sm font-semibold text-bad">Danger zone</h2>
        <p className="mt-1 text-sm text-muted">Deleting a game removes its play-by-play and stats.</p>
        <form action={deleteGame} className="mt-3">
          <input type="hidden" name="gameId" value={gameId} />
          <SubmitButton variant="danger" pendingText="Deleting…">Delete game</SubmitButton>
        </form>
      </Card>
    </div>
  );
}

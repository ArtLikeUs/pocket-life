import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getPlayer } from "@/lib/db/players";
import { getTeams } from "@/lib/db/teams";
import { PageHeader, Card } from "@/components/ui";
import { PlayerForm } from "@/components/player-form";
import { SubmitButton } from "@/components/submit-button";
import { updatePlayer, deletePlayer } from "../actions";

export const dynamic = "force-dynamic";

export default async function EditPlayerPage({
  params,
}: {
  params: Promise<{ playerId: string }>;
}) {
  await requireAdmin();
  const { playerId } = await params;
  const [player, teams] = await Promise.all([getPlayer(playerId), getTeams()]);
  if (!player) notFound();

  return (
    <div className="space-y-8">
      <PageHeader title={`Edit ${player.name}`} />
      <PlayerForm action={updatePlayer.bind(null, playerId)} player={player} teams={teams} submitLabel="Save changes" />

      <Card className="max-w-lg border-bad/30">
        <h2 className="text-sm font-semibold text-bad">Danger zone</h2>
        <p className="mt-1 text-sm text-muted">Deleting a player removes their stat history.</p>
        <form action={deletePlayer} className="mt-3">
          <input type="hidden" name="playerId" value={playerId} />
          <SubmitButton variant="danger" pendingText="Deleting…">Delete player</SubmitButton>
        </form>
      </Card>
    </div>
  );
}

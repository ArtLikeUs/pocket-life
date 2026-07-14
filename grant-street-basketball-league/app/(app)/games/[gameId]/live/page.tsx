import { notFound, redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getGame } from "@/lib/db/games";
import { getTeam } from "@/lib/db/teams";
import { getActiveRoster, getGameEvents } from "@/lib/db/live";
import { LiveGame } from "@/components/live-game";

export const dynamic = "force-dynamic";

export default async function LiveGamePage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const user = await requireAdmin();
  const { gameId } = await params;
  const game = await getGame(gameId);
  if (!game) notFound();
  if (game.status === "scheduled") redirect(`/games/${gameId}/setup`);
  if (game.status === "final") redirect(`/games/${gameId}/box-score`);

  const [roster, events, homeTeam, awayTeam] = await Promise.all([
    getActiveRoster(gameId),
    getGameEvents(gameId),
    getTeam(game.home_team_id),
    getTeam(game.away_team_id),
  ]);
  if (roster.length === 0) redirect(`/games/${gameId}/setup`);

  return (
    <div className="mx-auto max-w-2xl">
      <LiveGame
        gameId={gameId}
        home={{ id: game.home_team_id, name: game.home_team_name, color: homeTeam?.primary_color ?? "#ff7a1a" }}
        away={{ id: game.away_team_id, name: game.away_team_name, color: awayTeam?.primary_color ?? "#14181d" }}
        roster={roster}
        initialEvents={events}
        userId={user.id}
      />
    </div>
  );
}

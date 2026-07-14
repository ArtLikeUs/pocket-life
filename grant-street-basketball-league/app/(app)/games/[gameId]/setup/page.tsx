import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getGame } from "@/lib/db/games";
import { getSetupRoster } from "@/lib/db/live";
import { PageHeader } from "@/components/ui";
import { SetupForm } from "@/components/setup-form";
import { confirmGameSetup } from "./actions";
import { fmtDate, fmtTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function GameSetupPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  await requireAdmin();
  const { gameId } = await params;
  const game = await getGame(gameId);
  if (!game) notFound();

  const roster = await getSetupRoster(game.home_team_id, game.away_team_id, gameId);
  const action = confirmGameSetup.bind(null, gameId);

  return (
    <div>
      <PageHeader
        title={`${game.away_team_name} @ ${game.home_team_name}`}
        subtitle={`Pre-game setup · ${fmtDate(game.game_date)}${game.game_time ? ` · ${fmtTime(game.game_time)}` : ""}`}
      />
      <p className="mb-4 text-sm text-muted">
        Mark players Active/Inactive and pick each team&apos;s starters. Games played are tracked
        automatically from who is active. You can edit the roster later if needed.
      </p>
      <SetupForm
        roster={roster}
        home={{ id: game.home_team_id, name: game.home_team_name }}
        away={{ id: game.away_team_id, name: game.away_team_name }}
        action={action}
        live={game.status === "live"}
      />
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPlayer } from "@/lib/db/players";
import { getTeam } from "@/lib/db/teams";
import { getPlayerSeason } from "@/lib/db/stats";
import { getSessionUser } from "@/lib/auth";
import { PageHeader, Card, LinkButton } from "@/components/ui";
import { fmtPct } from "@/lib/format";

export const dynamic = "force-dynamic";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-surface-2 px-3 py-2 text-center">
      <div className="text-lg font-bold">{value}</div>
      <div className="text-xs uppercase tracking-wide text-muted">{label}</div>
    </div>
  );
}

export default async function PlayerDetailPage({
  params,
}: {
  params: Promise<{ playerId: string }>;
}) {
  const { playerId } = await params;
  const player = await getPlayer(playerId);
  if (!player) notFound();
  const [team, season, user] = await Promise.all([
    getTeam(player.team_id),
    getPlayerSeason(playerId),
    getSessionUser(),
  ]);

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <span className="grid h-16 w-16 place-items-center overflow-hidden rounded-full bg-surface-2 text-lg">
          {player.photo_url
            ? <Image src={player.photo_url} alt="" width={64} height={64} className="h-full w-full object-cover" />
            : `#${player.jersey_number}`}
        </span>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">{player.name}</h1>
          <p className="text-sm text-muted">
            #{player.jersey_number}
            {team && <> · <Link href={`/teams/${team.id}`} className="hover:text-accent">{team.name}</Link></>}
            {player.position && <> · {player.position}</>}
            {player.height && <> · {player.height}</>}
            {player.weight && <> · {player.weight} lb</>}
          </p>
        </div>
        {user?.role === "admin" && (
          <LinkButton href={`/admin/players/${player.id}`} variant="ghost">Edit</LinkButton>
        )}
      </div>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Season averages</h2>
      {!season || season.games_played === 0 ? (
        <Card><p className="text-sm text-muted">No games played yet.</p></Card>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            <Stat label="GP" value={season.games_played} />
            <Stat label="PPG" value={season.ppg ?? 0} />
            <Stat label="RPG" value={season.rpg ?? 0} />
            <Stat label="APG" value={season.apg ?? 0} />
            <Stat label="FG%" value={fmtPct(season.fg_pct)} />
            <Stat label="3P%" value={fmtPct(season.three_pct)} />
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            <Stat label="PTS" value={season.points} />
            <Stat label="REB" value={season.reb} />
            <Stat label="AST" value={season.ast} />
            <Stat label="STL" value={season.stl} />
            <Stat label="BLK" value={season.blk} />
            <Stat label="TS%" value={fmtPct(season.ts_pct)} />
          </div>
        </div>
      )}
    </div>
  );
}

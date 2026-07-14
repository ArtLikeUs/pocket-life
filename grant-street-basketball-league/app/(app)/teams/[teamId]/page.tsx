import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTeam, getTeamRoster } from "@/lib/db/teams";
import { getSessionUser } from "@/lib/auth";
import { PageHeader, EmptyState, LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function TeamDetailPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const [team, roster, user] = await Promise.all([
    getTeam(teamId),
    getTeamRoster(teamId),
    getSessionUser(),
  ]);
  if (!team) notFound();

  return (
    <div>
      <PageHeader
        title={team.name}
        subtitle={team.coach ? `Coach ${team.coach}` : undefined}
        action={user?.role === "admin"
          ? <LinkButton href={`/admin/teams/${team.id}`} variant="ghost">Edit</LinkButton>
          : undefined}
      />

      <div
        className="mb-6 h-1.5 w-full rounded-full"
        style={{ background: `linear-gradient(90deg, ${team.primary_color}, ${team.secondary_color})` }}
      />

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
        Roster ({roster.length})
      </h2>
      {roster.length === 0 ? (
        <EmptyState>No players on this roster yet.</EmptyState>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {roster.map((p) => (
            <li key={p.id}>
              <Link href={`/players/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-surface-2 text-sm">
                  {p.photo_url
                    ? <Image src={p.photo_url} alt="" width={36} height={36} className="h-full w-full object-cover" />
                    : `#${p.jersey_number}`}
                </span>
                <span className="w-8 text-center font-mono text-sm text-muted">#{p.jersey_number}</span>
                <span className="flex-1 font-medium">{p.name}</span>
                {p.position && <span className="text-sm text-muted">{p.position}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

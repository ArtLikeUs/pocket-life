import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllPlayersWithTeam } from "@/lib/db/players";
import { PageHeader, EmptyState, LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminPlayersPage() {
  await requireAdmin();
  const players = await getAllPlayersWithTeam();

  return (
    <div>
      <PageHeader
        title="Players"
        subtitle={`${players.length} players`}
        action={<LinkButton href="/admin/players/new">+ New player</LinkButton>}
      />
      {players.length === 0 ? (
        <EmptyState>No players yet. Add players to a team.</EmptyState>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {players.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/players/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                <span className="w-8 text-center font-mono text-sm text-muted">#{p.jersey_number}</span>
                <span className="flex-1 font-medium">{p.name}</span>
                <span className="text-sm text-muted">{p.team_name}</span>
                <span className="text-muted">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import Link from "next/link";
import Image from "next/image";
import { getAllPlayersWithTeam } from "@/lib/db/players";
import { PageHeader, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PlayersPage() {
  const players = await getAllPlayersWithTeam();
  const sorted = [...players].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <PageHeader title="Players" subtitle={`${players.length} players`} />
      {sorted.length === 0 ? (
        <EmptyState>No players have been added yet.</EmptyState>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {sorted.map((p) => (
            <li key={p.id}>
              <Link href={`/players/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-surface-2 text-xs">
                  {p.photo_url
                    ? <Image src={p.photo_url} alt="" width={36} height={36} className="h-full w-full object-cover" />
                    : `#${p.jersey_number}`}
                </span>
                <span className="flex-1 font-medium">{p.name}</span>
                <span className="text-sm text-muted">{p.team_name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

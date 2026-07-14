import Link from "next/link";
import Image from "next/image";
import { requireAdmin } from "@/lib/auth";
import { getTeams } from "@/lib/db/teams";
import { PageHeader, EmptyState, LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminTeamsPage() {
  await requireAdmin();
  const teams = await getTeams();

  return (
    <div>
      <PageHeader
        title="Teams"
        subtitle={`${teams.length} / 12 teams`}
        action={<LinkButton href="/admin/teams/new">+ New team</LinkButton>}
      />
      {teams.length === 0 ? (
        <EmptyState>No teams yet. Create the first one.</EmptyState>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {teams.map((t) => (
            <li key={t.id}>
              <Link href={`/admin/teams/${t.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                <span
                  className="grid h-9 w-9 place-items-center overflow-hidden rounded-full text-sm"
                  style={{ backgroundColor: t.primary_color }}
                >
                  {t.logo_url
                    ? <Image src={t.logo_url} alt="" width={36} height={36} className="h-full w-full object-cover" />
                    : "🏀"}
                </span>
                <span className="flex-1 font-medium">{t.name}</span>
                {t.coach && <span className="text-sm text-muted">{t.coach}</span>}
                <span className="text-muted">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

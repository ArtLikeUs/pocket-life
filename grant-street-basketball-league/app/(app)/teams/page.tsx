import Link from "next/link";
import Image from "next/image";
import { getTeams } from "@/lib/db/teams";
import { PageHeader, EmptyState, Card } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function TeamsPage() {
  const teams = await getTeams();
  return (
    <div>
      <PageHeader title="Teams" subtitle="Grant Street Basketball League" />
      {teams.length === 0 ? (
        <EmptyState>No teams have been added yet.</EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((t) => (
            <Link key={t.id} href={`/teams/${t.id}`}>
              <Card className="flex items-center gap-3 transition-colors hover:border-accent">
                <span
                  className="grid h-12 w-12 place-items-center overflow-hidden rounded-full text-lg"
                  style={{ backgroundColor: t.primary_color }}
                >
                  {t.logo_url
                    ? <Image src={t.logo_url} alt="" width={48} height={48} className="h-full w-full object-cover" />
                    : "🏀"}
                </span>
                <div>
                  <p className="font-semibold">{t.name}</p>
                  {t.coach && <p className="text-sm text-muted">Coach {t.coach}</p>}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

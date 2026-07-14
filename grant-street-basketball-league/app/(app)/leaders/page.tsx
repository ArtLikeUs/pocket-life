import { getLeagueLeaders } from "@/lib/db/stats";
import { PageHeader, EmptyState } from "@/components/ui";
import { LeadersTable } from "@/components/leaders-table";

export const dynamic = "force-dynamic";

export default async function LeadersPage() {
  const rows = await getLeagueLeaders();
  return (
    <div>
      <PageHeader title="League Leaders" subtitle="Tap a stat to sort" />
      {rows.length === 0 ? (
        <EmptyState>Leaders appear once players record stats.</EmptyState>
      ) : (
        <LeadersTable rows={rows} />
      )}
    </div>
  );
}

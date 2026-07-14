import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { PageHeader, Card } from "@/components/ui";

export const dynamic = "force-dynamic";

const SECTIONS = [
  { href: "/admin/teams", title: "Teams", desc: "Create teams, logos, colors, coaches." },
  { href: "/admin/players", title: "Players", desc: "Rosters, jersey numbers, photos (max 12/team)." },
  { href: "/admin/schedule", title: "Schedule", desc: "Create and edit games. Start live scoring." },
];

export default async function AdminPage() {
  await requireAdmin();
  return (
    <div>
      <PageHeader title="Admin" subtitle="Manage the league." />
      <div className="grid gap-4 sm:grid-cols-3">
        {SECTIONS.map((s) => (
          <Link key={s.href} href={s.href}>
            <Card className="h-full transition-colors hover:border-accent">
              <h2 className="font-semibold">{s.title}</h2>
              <p className="mt-1 text-sm text-muted">{s.desc}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { NavLinks, type NavItem } from "@/components/nav-links";
import { SignOutButton } from "@/components/sign-out-button";

const BASE_NAV: NavItem[] = [
  { href: "/", label: "Dashboard" },
  { href: "/standings", label: "Standings" },
  { href: "/schedule", label: "Schedule" },
  { href: "/teams", label: "Teams" },
  { href: "/players", label: "Players" },
  { href: "/leaders", label: "Leaders" },
];

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const nav = user.role === "admin"
    ? [...BASE_NAV, { href: "/admin", label: "Admin" }]
    : BASE_NAV;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-lg">🏀</span>
            <span className="hidden sm:inline">Grant Street BBL</span>
          </Link>
          <div className="flex items-center gap-3">
            {user.role === "admin" && (
              <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">
                Admin
              </span>
            )}
            <SignOutButton />
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-2">
          <NavLinks items={nav} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}

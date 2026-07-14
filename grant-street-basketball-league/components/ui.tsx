import Link from "next/link";

export function PageHeader({
  title, subtitle, action,
}: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-border bg-surface p-4 ${className}`}>{children}</div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border py-12 text-center text-sm text-muted">
      {children}
    </div>
  );
}

export function Field({ label, htmlFor, children, hint }: {
  label: string; htmlFor?: string; children: React.ReactNode; hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-muted">{label}</label>
      {children}
      {hint && <p className="text-xs text-muted/70">{hint}</p>}
    </div>
  );
}

const inputBase =
  "w-full rounded-lg border border-border bg-surface-2 px-3 py-2.5 text-base outline-none focus:border-accent";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputBase} ${props.className ?? ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputBase} ${props.className ?? ""}`} />;
}

export function LinkButton({ href, children, variant = "primary" }: {
  href: string; children: React.ReactNode; variant?: "primary" | "ghost";
}) {
  const cls = variant === "primary"
    ? "bg-accent text-accent-fg"
    : "border border-border text-foreground hover:bg-surface-2";
  return (
    <Link href={href} className={`touch-btn rounded-lg px-4 py-2 text-sm font-semibold ${cls}`}>
      {children}
    </Link>
  );
}

"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children, pendingText = "Saving…", variant = "primary",
}: { children: React.ReactNode; pendingText?: string; variant?: "primary" | "danger" }) {
  const { pending } = useFormStatus();
  const cls = variant === "danger"
    ? "border border-bad/40 text-bad hover:bg-bad/10"
    : "bg-accent text-accent-fg";
  return (
    <button
      type="submit" disabled={pending}
      className={`touch-btn rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-60 ${cls}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}

"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "./actions";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

const initial: LoginState = { error: null };

function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initial);
  const next = useSearchParams().get("next") ?? "/";

  return (
    <form action={formAction} className="w-full max-w-sm space-y-5">
      <input type="hidden" name="next" value={next} />
      <div className="space-y-2">
        <label htmlFor="email" className="block text-sm text-muted">Email</label>
        <input
          id="email" name="email" type="email" autoComplete="email" required
          className="w-full rounded-lg border border-border bg-surface px-3 py-3 text-base outline-none focus:border-accent"
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="password" className="block text-sm text-muted">Password</label>
        <input
          id="password" name="password" type="password" autoComplete="current-password" required
          className="w-full rounded-lg border border-border bg-surface px-3 py-3 text-base outline-none focus:border-accent"
        />
      </div>
      {state.error && (
        <p className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{state.error}</p>
      )}
      <button
        type="submit" disabled={pending}
        className="touch-btn w-full rounded-lg bg-accent px-4 py-3 font-semibold text-accent-fg disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-6">
      <div className="text-center">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-accent text-2xl">🏀</div>
        <h1 className="text-xl font-bold tracking-tight">Grant Street Basketball League</h1>
        <p className="mt-1 text-sm text-muted">Sign in to continue</p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}

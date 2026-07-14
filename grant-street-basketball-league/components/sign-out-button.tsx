import { signOut } from "@/app/login/actions";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="touch-btn rounded-lg border border-border px-3 py-2 text-sm text-muted hover:text-foreground"
      >
        Sign out
      </button>
    </form>
  );
}

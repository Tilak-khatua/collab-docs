"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const SEEDED = [
  { email: "ada@collabdocs.dev", name: "Ada Lovelace" },
  { email: "grace@collabdocs.dev", name: "Grace Hopper" },
  { email: "linus@collabdocs.dev", name: "Linus Torvalds" },
];

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function signIn(value: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: value }),
      });
      if (!res.ok) {
        const data: unknown = await res.json().catch(() => null);
        const msg =
          data && typeof data === "object" && "error" in data
            ? String((data as { error: unknown }).error)
            : "Could not sign in.";
        setError(msg);
        return;
      }
      router.push("/documents");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-6 shadow-sm">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void signIn(email);
        }}
        className="space-y-3"
      >
        <label htmlFor="email" className="block text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@collabdocs.dev"
          className="w-full rounded-lg border border-[var(--color-line)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent-soft)]"
        />
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || !email}
          className="w-full rounded-lg bg-[var(--color-accent)] px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "Signing in…" : "Continue"}
        </button>
      </form>

      <div className="mt-5 border-t border-[var(--color-line)] pt-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
          Quick sign-in (demo accounts)
        </p>
        <div className="space-y-1.5">
          {SEEDED.map((u) => (
            <button
              key={u.email}
              type="button"
              disabled={busy}
              onClick={() => void signIn(u.email)}
              className="flex w-full items-center justify-between rounded-lg border border-[var(--color-line)] px-3 py-2 text-left text-sm transition hover:bg-[var(--color-accent-soft)] disabled:opacity-50"
            >
              <span className="font-medium">{u.name}</span>
              <span className="text-[var(--color-muted)]">{u.email}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

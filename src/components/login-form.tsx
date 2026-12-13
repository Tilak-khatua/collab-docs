"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const SEEDED = [
  { email: "ada@collabdocs.dev", name: "Ada Lovelace" },
  { email: "grace@collabdocs.dev", name: "Grace Hopper" },
  { email: "linus@collabdocs.dev", name: "Linus Torvalds" },
];

function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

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
    <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-6 shadow-[var(--shadow-card)]">
      <div className="space-y-2">
        {SEEDED.map((u) => (
          <button
            key={u.email}
            type="button"
            disabled={busy}
            onClick={() => void signIn(u.email)}
            className="focus-ring flex w-full items-center gap-3 rounded-xl border border-[var(--color-line)] px-3 py-2.5 text-left transition hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]/50 disabled:opacity-50"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-sm font-semibold text-[var(--color-accent)]">
              {initials(u.name)}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-[var(--color-ink)]">{u.name}</span>
              <span className="block truncate text-xs text-[var(--color-muted)]">{u.email}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-[var(--color-muted)]">
        <span className="h-px flex-1 bg-[var(--color-line)]" />
        or use an email
        <span className="h-px flex-1 bg-[var(--color-line)]" />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void signIn(email);
        }}
        className="space-y-2.5"
      >
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@collabdocs.dev"
          aria-label="Email"
          className="focus-ring w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 py-2.5 text-sm text-[var(--color-ink)] outline-none placeholder:text-[var(--color-muted)]"
        />
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || !email}
          className="focus-ring w-full rounded-xl bg-[var(--color-ink)] px-3 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--color-ink-soft)] disabled:opacity-40"
        >
          {busy ? "Signing in…" : "Continue"}
        </button>
      </form>
    </div>
  );
}

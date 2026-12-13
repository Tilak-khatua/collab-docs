"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";

interface Props {
  user: { name: string; email: string };
  children?: ReactNode;
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function AppHeader({ user, children }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--color-line)] bg-[var(--color-paper)]/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-5">
        <Link
          href="/documents"
          className="font-display text-xl text-[var(--color-ink)]"
          aria-label="Collab Docs home"
        >
          Collab<span className="text-[var(--color-accent)]">.</span>Docs
        </Link>

        <div className="min-w-0 flex-1">{children}</div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 sm:flex">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-xs font-semibold text-[var(--color-accent)]"
              title={user.email}
            >
              {initials(user.name)}
            </span>
            <span className="text-sm text-[var(--color-ink-soft)]">{user.name}</span>
          </div>
          <button
            onClick={() => void logout()}
            disabled={busy}
            className="rounded-lg px-3 py-1.5 text-sm text-[var(--color-muted)] transition hover:bg-[var(--color-canvas)] hover:text-[var(--color-ink)] disabled:opacity-50"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}

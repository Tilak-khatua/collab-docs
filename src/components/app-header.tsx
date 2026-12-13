"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";

interface Props {
  user: { name: string; email: string };
  children?: ReactNode;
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
    <header className="sticky top-0 z-20 border-b border-[var(--color-line)] bg-[var(--color-paper)]/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
        <Link href="/documents" className="flex items-center gap-2 font-semibold">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--color-accent)] text-sm font-bold text-white">
            C
          </span>
          <span className="hidden sm:inline">Collab Docs</span>
        </Link>

        <div className="min-w-0 flex-1">{children}</div>

        <div className="flex items-center gap-2">
          <span
            className="hidden text-sm text-[var(--color-muted)] sm:inline"
            title={user.email}
          >
            {user.name}
          </span>
          <button
            onClick={() => void logout()}
            disabled={busy}
            className="rounded-lg border border-[var(--color-line)] px-3 py-1.5 text-sm transition hover:bg-[var(--color-canvas)] disabled:opacity-50"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}

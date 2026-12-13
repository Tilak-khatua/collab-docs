"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { trpc } from "@/trpc/client";

interface Collaborator {
  userId: string;
  name: string;
  email: string;
  role: "viewer" | "editor";
}

interface Props {
  docId: string;
  collaborators: Collaborator[];
  onClose: () => void;
}

export function ShareDialog({ docId, collaborators, onClose }: Props) {
  const utils = trpc.useUtils();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"viewer" | "editor">("viewer");
  const [error, setError] = useState<string | null>(null);

  const invalidate = () => utils.document.get.invalidate({ id: docId });

  const share = trpc.document.share.useMutation({
    onSuccess: () => {
      setEmail("");
      setError(null);
      invalidate();
    },
    onError: (e) => setError(e.message),
  });
  const unshare = trpc.document.unshare.useMutation({ onSuccess: invalidate });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Share document"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Share document</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-[var(--color-muted)] hover:bg-[var(--color-canvas)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            share.mutate({ id: docId, email, role });
          }}
          className="space-y-2"
        >
          <div className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Add people by email"
              className="min-w-0 flex-1 rounded-lg border border-[var(--color-line)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent-soft)]"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "viewer" | "editor")}
              className="rounded-lg border border-[var(--color-line)] px-2 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
              aria-label="Access level"
            >
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
            </select>
          </div>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={share.isPending || !email}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-accent)] px-3.5 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {share.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Share
          </button>
        </form>

        <div className="mt-5">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
            People with access
          </p>
          {collaborators.length === 0 ? (
            <p className="text-sm text-[var(--color-muted)]">
              Only you have access so far.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {collaborators.map((c) => (
                <li
                  key={c.userId}
                  className="flex items-center justify-between rounded-lg border border-[var(--color-line)] px-3 py-2 text-sm"
                >
                  <span className="min-w-0">
                    <span className="font-medium">{c.name}</span>{" "}
                    <span className="text-[var(--color-muted)]">· {c.email}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="rounded-full bg-[var(--color-accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--color-accent)]">
                      {c.role === "editor" ? "Editor" : "Viewer"}
                    </span>
                    <button
                      onClick={() => unshare.mutate({ id: docId, userId: c.userId })}
                      disabled={unshare.isPending}
                      className="text-xs text-red-600 hover:underline disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

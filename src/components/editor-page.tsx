"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ArrowLeft, Check, Loader2, Lock, Share2 } from "lucide-react";
import { DocumentEditor } from "./editor";
import { ExportMenu } from "./export-menu";
import { ShareDialog } from "./share-dialog";
import { trpc } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/types";

type DocData = RouterOutputs["document"]["get"];
type SaveStatus = "idle" | "saving" | "saved" | "error";

export function EditorPage({ id }: { id: string }) {
  const query = trpc.document.get.useQuery({ id }, { refetchOnWindowFocus: false });

  if (query.isLoading) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-10">
        <div className="h-9 w-1/2 animate-pulse rounded bg-[var(--color-line)]" />
        <div className="mt-6 h-96 animate-pulse rounded-2xl bg-[var(--color-paper)]" />
      </div>
    );
  }

  if (query.error) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20 text-center">
        <p className="font-display text-2xl text-[var(--color-ink)]">
          This document isn’t available
        </p>
        <p className="mt-2 text-sm text-[var(--color-muted)]">{query.error.message}</p>
        <Link
          href="/documents"
          className="mt-5 inline-block rounded-xl bg-[var(--color-ink)] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--color-ink-soft)]"
        >
          Back to your documents
        </Link>
      </div>
    );
  }

  if (!query.data) return null;
  return <EditorView key={id} doc={query.data} />;
}

function EditorView({ doc }: { doc: DocData }) {
  const utils = trpc.useUtils();
  const [title, setTitle] = useState(doc.title);
  const [html, setHtml] = useState(doc.content);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [shareOpen, setShareOpen] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateContent = trpc.document.updateContent.useMutation({
    onSuccess: () => setStatus("saved"),
    onError: () => setStatus("error"),
  });
  const rename = trpc.document.rename.useMutation({
    onSuccess: () => utils.document.list.invalidate(),
  });

  const onChange = useCallback(
    (next: string) => {
      setHtml(next);
      setStatus("saving");
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        updateContent.mutate({ id: doc.id, content: next });
      }, 800);
    },
    [doc.id, updateContent],
  );

  function commitTitle() {
    const trimmed = title.trim();
    if (!trimmed || trimmed === doc.title) {
      setTitle(doc.title);
      return;
    }
    rename.mutate({ id: doc.id, title: trimmed });
  }

  const canEdit = doc.access.canEdit;
  const canManage = doc.access.canManage;

  return (
    <div className="mx-auto max-w-2xl px-5 py-7">
      {/* Document action row */}
      <div className="mb-5 flex items-center gap-3">
        <Link
          href="/documents"
          aria-label="Back to your documents"
          className="focus-ring -ml-1.5 rounded-lg p-1.5 text-[var(--color-muted)] transition hover:bg-[var(--color-paper)] hover:text-[var(--color-ink)]"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>

        <input
          value={title}
          disabled={!canEdit}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          aria-label="Document title"
          className="focus-ring min-w-0 flex-1 rounded-lg bg-transparent px-1.5 py-1 font-display text-2xl text-[var(--color-ink)] outline-none transition focus:bg-[var(--color-paper)] disabled:cursor-default"
        />

        <SaveIndicator status={status} canEdit={canEdit} />

        <ExportMenu title={title} html={html} />

        {canManage && (
          <button
            onClick={() => setShareOpen(true)}
            className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-ink)] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[var(--color-ink-soft)]"
          >
            <Share2 className="h-4 w-4" />
            Share
          </button>
        )}
      </div>

      {!canEdit && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-[var(--color-accent)]/20 bg-[var(--color-accent-soft)] px-3.5 py-2.5 text-sm text-[var(--color-accent)]">
          <Lock className="h-4 w-4 shrink-0" />
          View-only — this document belongs to {doc.owner.name}.
        </div>
      )}

      <DocumentEditor
        initialContent={doc.content}
        editable={canEdit}
        onChange={canEdit ? onChange : undefined}
      />

      {canManage && shareOpen && (
        <ShareDialog
          docId={doc.id}
          collaborators={doc.collaborators}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}

function SaveIndicator({ status, canEdit }: { status: SaveStatus; canEdit: boolean }) {
  if (!canEdit) return null;
  const map: Record<SaveStatus, { text: string; cls: string; icon: React.ReactNode }> = {
    idle: {
      text: "All changes saved",
      cls: "text-[var(--color-muted)]",
      icon: <Check className="h-3.5 w-3.5" />,
    },
    saving: {
      text: "Saving…",
      cls: "text-[var(--color-muted)]",
      icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />,
    },
    saved: {
      text: "Saved",
      cls: "text-emerald-600",
      icon: <Check className="h-3.5 w-3.5" />,
    },
    error: {
      text: "Save failed — keep typing to retry",
      cls: "text-red-600",
      icon: <span aria-hidden>!</span>,
    },
  };
  const s = map[status];
  return (
    <span className={`hidden items-center gap-1.5 text-xs sm:flex ${s.cls}`}>
      {s.icon}
      {s.text}
    </span>
  );
}

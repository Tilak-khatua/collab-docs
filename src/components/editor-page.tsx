"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ArrowLeft, Check, Loader2, Lock, Share2 } from "lucide-react";
import { DocumentEditor } from "./editor";
import { ShareDialog } from "./share-dialog";
import { trpc } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/types";

type DocData = RouterOutputs["document"]["get"];
type SaveStatus = "idle" | "saving" | "saved" | "error";

export function EditorPage({ id }: { id: string }) {
  const query = trpc.document.get.useQuery({ id }, { refetchOnWindowFocus: false });

  if (query.isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="h-8 w-1/2 animate-pulse rounded bg-[var(--color-line)]" />
        <div className="mt-6 h-96 animate-pulse rounded-xl bg-[var(--color-paper)]" />
      </div>
    );
  }

  if (query.error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-medium">Couldn’t open this document</p>
        <p className="mt-1 text-sm text-[var(--color-muted)]">{query.error.message}</p>
        <Link
          href="/documents"
          className="mt-4 inline-block rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white"
        >
          Back to documents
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
    (html: string) => {
      setStatus("saving");
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        updateContent.mutate({ id: doc.id, content: html });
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
    <div className="mx-auto max-w-3xl px-4 py-6">
      {/* Document action row */}
      <div className="mb-4 flex items-center gap-3">
        <Link
          href="/documents"
          aria-label="Back to documents"
          className="rounded-md p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-paper)]"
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
          className="min-w-0 flex-1 rounded-md bg-transparent px-1 text-lg font-semibold outline-none focus:bg-[var(--color-paper)] disabled:cursor-default"
        />

        <SaveIndicator status={status} canEdit={canEdit} />

        {canManage && (
          <button
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-accent)] px-3 py-1.5 text-sm font-medium text-white transition hover:opacity-90"
          >
            <Share2 className="h-4 w-4" />
            Share
          </button>
        )}
      </div>

      {!canEdit && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-[var(--color-line)] bg-[var(--color-accent-soft)] px-3 py-2 text-sm text-[var(--color-accent)]">
          <Lock className="h-4 w-4" />
          You have view-only access to this document (owned by {doc.owner.name}).
        </div>
      )}

      <DocumentEditor
        initialContent={doc.content}
        editable={canEdit}
        onChange={canEdit ? onChange : undefined}
      />

      {shareOpen && (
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
    idle: { text: "All changes saved", cls: "text-[var(--color-muted)]", icon: <Check className="h-3.5 w-3.5" /> },
    saving: { text: "Saving…", cls: "text-[var(--color-muted)]", icon: <Loader2 className="h-3.5 w-3.5 animate-spin" /> },
    saved: { text: "Saved", cls: "text-green-600", icon: <Check className="h-3.5 w-3.5" /> },
    error: { text: "Save failed", cls: "text-red-600", icon: <span>!</span> },
  };
  const s = map[status];
  return (
    <span className={`hidden items-center gap-1 text-xs sm:flex ${s.cls}`}>
      {s.icon}
      {s.text}
    </span>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FilePlus2, FileUp, Loader2, Trash2 } from "lucide-react";
import { trpc } from "@/trpc/client";

function formatDate(d: Date): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(d));
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function Dashboard() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const list = trpc.document.list.useQuery();
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const create = trpc.document.create.useMutation({
    onSuccess: ({ id }) => router.push(`/documents/${id}`),
  });
  const remove = trpc.document.remove.useMutation({
    onSuccess: () => utils.document.list.invalidate(),
  });

  async function onUpload(file: File) {
    setUploadError(null);
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data
            ? String((data as { error: unknown }).error)
            : "Upload failed.";
        setUploadError(msg);
        return;
      }
      if (data && typeof data === "object" && "id" in data) {
        router.push(`/documents/${String((data as { id: unknown }).id)}`);
      }
    } catch {
      setUploadError("Network error during upload.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-12">
      {/* Masthead */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[var(--color-ink)]">Your documents</h1>
          <p className="mt-1.5 text-[15px] text-[var(--color-muted)]">
            Start a new draft, or bring in a .txt, .md, or .docx file.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => create.mutate({})}
            disabled={create.isPending}
            className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[var(--color-ink)] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--color-ink-soft)] disabled:opacity-50"
          >
            {create.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FilePlus2 className="h-4 w-4" />
            )}
            New document
          </button>
          <button
            onClick={() => fileInput.current?.click()}
            disabled={uploading}
            className="focus-ring inline-flex items-center gap-2 rounded-xl border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-2.5 text-sm font-medium text-[var(--color-ink-soft)] transition hover:border-[var(--color-accent)] disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileUp className="h-4 w-4" />
            )}
            Import file
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".txt,.md,.docx"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onUpload(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>
      {uploadError && (
        <p role="alert" className="-mt-8 text-sm text-red-600">
          {uploadError}
        </p>
      )}

      {list.isLoading && <SkeletonGrid />}

      {list.error && (
        <p role="alert" className="text-sm text-red-600">
          Couldn’t load your documents: {list.error.message}
        </p>
      )}

      {list.data && (
        <>
          <Section title="Yours">
            {list.data.owned.length === 0 ? (
              <EmptyState text="No documents yet — your first draft is one click away." />
            ) : (
              <Grid>
                {list.data.owned.map((d) => (
                  <DocCard
                    key={d.id}
                    href={`/documents/${d.id}`}
                    title={d.title}
                    preview={d.preview}
                    footer={
                      <span className="text-xs text-[var(--color-muted)]">
                        Edited {formatDate(d.updatedAt)}
                      </span>
                    }
                    onDelete={() => {
                      if (confirm(`Delete “${d.title}”? This can’t be undone here.`))
                        remove.mutate({ id: d.id });
                    }}
                    deleting={remove.isPending && remove.variables?.id === d.id}
                  />
                ))}
              </Grid>
            )}
          </Section>

          <Section title="Shared with you">
            {list.data.shared.length === 0 ? (
              <EmptyState text="When someone shares a document with you, it shows up here." />
            ) : (
              <Grid>
                {list.data.shared.map((d) => (
                  <DocCard
                    key={d.id}
                    href={`/documents/${d.id}`}
                    title={d.title}
                    preview={d.preview}
                    badge={d.role === "editor" ? "Can edit" : "View only"}
                    footer={
                      <span className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[10px] font-semibold text-[var(--color-accent)]">
                          {initials(d.ownerName)}
                        </span>
                        <span className="text-xs text-[var(--color-muted)]">{d.ownerName}</span>
                      </span>
                    }
                  />
                ))}
              </Grid>
            )}
          </Section>
        </>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-4 flex items-center gap-3">
        <h2 className="font-display text-lg text-[var(--color-ink-soft)]">{title}</h2>
        <span className="h-px flex-1 bg-[var(--color-line)]" />
      </div>
      {children}
    </section>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
  );
}

function DocCard({
  href,
  title,
  preview,
  badge,
  footer,
  onDelete,
  deleting,
}: {
  href: string;
  title: string;
  preview: string;
  badge?: string;
  footer: React.ReactNode;
  onDelete?: () => void;
  deleting?: boolean;
}) {
  return (
    <article className="group relative flex flex-col rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-5 shadow-[var(--shadow-card)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--color-accent)]/40 hover:shadow-[var(--shadow-lift)]">
      <a href={href} className="focus-ring flex flex-1 flex-col rounded-lg">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg leading-snug text-[var(--color-ink)]">{title}</h3>
          {badge && (
            <span className="mt-0.5 shrink-0 rounded-full bg-[var(--color-accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-accent)]">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-2 line-clamp-3 min-h-[3.5rem] text-sm leading-relaxed text-[var(--color-muted)]">
          {preview || "Empty document"}
        </p>
      </a>
      <div className="mt-4 border-t border-[var(--color-line)] pt-3">{footer}</div>
      {onDelete && (
        <button
          onClick={onDelete}
          disabled={deleting}
          aria-label="Delete document"
          className="absolute right-3 top-3 rounded-lg p-1.5 text-[var(--color-muted)] opacity-0 transition hover:bg-red-50 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100 disabled:opacity-50"
        >
          {deleting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </button>
      )}
    </article>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--color-line)] bg-[var(--color-paper)]/50 p-10 text-center text-sm text-[var(--color-muted)]">
      {text}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-40 animate-pulse rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)]"
        />
      ))}
    </div>
  );
}

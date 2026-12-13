"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FilePlus2, FileUp, Loader2, Trash2, Users } from "lucide-react";
import { trpc } from "@/trpc/client";

function formatDate(d: Date): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(d));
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
    <div className="space-y-10">
      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Your documents</h1>
          <p className="text-sm text-[var(--color-muted)]">
            Create a doc, or import a .txt, .md, or .docx file (max 2 MB).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => create.mutate({})}
            disabled={create.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-accent)] px-3.5 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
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
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 py-2 text-sm font-medium transition hover:bg-[var(--color-canvas)] disabled:opacity-50"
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
        <p role="alert" className="-mt-6 text-sm text-red-600">
          {uploadError}
        </p>
      )}

      {list.isLoading && <SkeletonGrid />}

      {list.error && (
        <p role="alert" className="text-sm text-red-600">
          Couldn’t load documents: {list.error.message}
        </p>
      )}

      {list.data && (
        <>
          <Section title="Owned by me">
            {list.data.owned.length === 0 ? (
              <EmptyState text="No documents yet. Create your first one above." />
            ) : (
              <Grid>
                {list.data.owned.map((d) => (
                  <DocCard
                    key={d.id}
                    href={`/documents/${d.id}`}
                    title={d.title}
                    meta={`Edited ${formatDate(d.updatedAt)}`}
                    onDelete={() => {
                      if (confirm(`Delete “${d.title}”?`)) remove.mutate({ id: d.id });
                    }}
                    deleting={remove.isPending && remove.variables?.id === d.id}
                  />
                ))}
              </Grid>
            )}
          </Section>

          <Section title="Shared with me" icon={<Users className="h-4 w-4" />}>
            {list.data.shared.length === 0 ? (
              <EmptyState text="Nothing shared with you yet." />
            ) : (
              <Grid>
                {list.data.shared.map((d) => (
                  <DocCard
                    key={d.id}
                    href={`/documents/${d.id}`}
                    title={d.title}
                    badge={d.role === "editor" ? "Editor" : "Viewer"}
                    meta={`${d.ownerName} · ${formatDate(d.updatedAt)}`}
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

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)]">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
  );
}

function DocCard({
  href,
  title,
  meta,
  badge,
  onDelete,
  deleting,
}: {
  href: string;
  title: string;
  meta: string;
  badge?: string;
  onDelete?: () => void;
  deleting?: boolean;
}) {
  return (
    <div className="group relative rounded-xl border border-[var(--color-line)] bg-[var(--color-paper)] p-4 shadow-sm transition hover:border-[var(--color-accent)] hover:shadow">
      <a href={href} className="block">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 font-medium">{title}</h3>
          {badge && (
            <span className="shrink-0 rounded-full bg-[var(--color-accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--color-accent)]">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-6 text-xs text-[var(--color-muted)]">{meta}</p>
      </a>
      {onDelete && (
        <button
          onClick={onDelete}
          disabled={deleting}
          aria-label="Delete document"
          className="absolute right-3 top-3 hidden rounded-md p-1.5 text-[var(--color-muted)] transition hover:bg-red-50 hover:text-red-600 group-hover:block disabled:opacity-50"
        >
          {deleting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </button>
      )}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--color-line)] bg-[var(--color-paper)] p-8 text-center text-sm text-[var(--color-muted)]">
      {text}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-24 animate-pulse rounded-xl border border-[var(--color-line)] bg-[var(--color-paper)]"
        />
      ))}
    </div>
  );
}

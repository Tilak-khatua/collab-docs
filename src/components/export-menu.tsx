"use client";

import { useState } from "react";
import { Download, FileCode, FileText } from "lucide-react";
import { htmlToMarkdown } from "@/lib/html-to-markdown";

interface Props {
  title: string;
  html: string;
}

function slug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "document"
  );
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function downloadMarkdown(title: string, html: string) {
  const md = `# ${title}\n\n${htmlToMarkdown(html)}`;
  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug(title)}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function printPdf(title: string, html: string) {
  // No "noopener": that feature forces window.open to return null, and we need
  // the window reference to write the document and trigger print.
  const win = window.open("", "_blank");
  if (!win) {
    alert("Allow pop-ups to export as PDF, then try again.");
    return;
  }
  win.document.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>` +
      `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=swap">` +
      `<style>` +
      `body{font-family:'Newsreader',Georgia,serif;color:#17191f;max-width:46rem;margin:2.5rem auto;padding:0 1.5rem;line-height:1.75;}` +
      `h1.doc-title{font-size:2.25rem;margin:0 0 1.5rem;}` +
      `h1{font-size:2rem;}h2{font-size:1.6rem;}h3{font-size:1.3rem;}` +
      `ul,ol{padding-left:1.4rem;}a{color:#3a46e0;}` +
      `blockquote{border-left:2px solid #3a46e0;padding-left:1rem;font-style:italic;color:#2b2f38;}` +
      `@media print{body{margin:0;}}` +
      `</style></head><body>` +
      `<h1 class="doc-title">${escapeHtml(title)}</h1>${html}</body></html>`,
  );
  win.document.close();
  win.focus();
  // Give fonts a moment to load before the print dialog opens.
  setTimeout(() => win.print(), 350);
}

export function ExportMenu({ title, html }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-2 text-sm font-medium text-[var(--color-ink-soft)] transition hover:border-[var(--color-accent)]"
      >
        <Download className="h-4 w-4" />
        <span className="hidden sm:inline">Export</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} aria-hidden />
          <div
            role="menu"
            className="absolute right-0 z-40 mt-1.5 w-52 overflow-hidden rounded-xl border border-[var(--color-line)] bg-[var(--color-paper)] p-1 shadow-[var(--shadow-lift)]"
          >
            <button
              role="menuitem"
              onClick={() => {
                downloadMarkdown(title, html);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[var(--color-ink-soft)] transition hover:bg-[var(--color-accent-soft)]"
            >
              <FileCode className="h-4 w-4 text-[var(--color-muted)]" />
              Download as Markdown
            </button>
            <button
              role="menuitem"
              onClick={() => {
                printPdf(title, html);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[var(--color-ink-soft)] transition hover:bg-[var(--color-accent-soft)]"
            >
              <FileText className="h-4 w-4 text-[var(--color-muted)]" />
              Print / Save as PDF
            </button>
          </div>
        </>
      )}
    </div>
  );
}

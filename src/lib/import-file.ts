import mammoth from "mammoth";
import { marked } from "marked";
import { sanitizeHtml } from "./sanitize";

/** File types we accept for "import as a new document". Stated in the UI + README. */
export const SUPPORTED_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number];

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

export class ImportError extends Error {}

export interface ImportResult {
  title: string;
  /** Sanitized rich-text HTML ready to store as document content. */
  html: string;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Plain text -> paragraphs, preserving blank-line breaks. */
function textToHtml(text: string): string {
  const paragraphs = text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br>")}</p>`);
  return paragraphs.join("");
}

export function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot === -1 ? "" : filename.slice(dot).toLowerCase();
}

export function titleFromFilename(filename: string): string {
  const base = filename.replace(/\\/g, "/").split("/").pop() ?? filename;
  const ext = extensionOf(base);
  const name = ext ? base.slice(0, -ext.length) : base;
  const cleaned = name.replace(/[_-]+/g, " ").trim();
  return cleaned || "Imported document";
}

export function isSupportedExtension(ext: string): ext is SupportedExtension {
  return (SUPPORTED_EXTENSIONS as readonly string[]).includes(ext);
}

/**
 * Convert an uploaded file into sanitized document HTML.
 * Pure w.r.t. I/O — takes the bytes, returns the result (unit-testable).
 */
export async function importFile(
  filename: string,
  bytes: Buffer,
): Promise<ImportResult> {
  const ext = extensionOf(filename);
  if (!isSupportedExtension(ext)) {
    throw new ImportError(
      `Unsupported file type "${ext || "unknown"}". Allowed: ${SUPPORTED_EXTENSIONS.join(", ")}.`,
    );
  }
  if (bytes.length === 0) throw new ImportError("File is empty.");
  if (bytes.length > MAX_UPLOAD_BYTES) {
    throw new ImportError("File is larger than the 2 MB limit.");
  }

  let rawHtml: string;
  if (ext === ".docx") {
    const result = await mammoth.convertToHtml({ buffer: bytes });
    rawHtml = result.value;
  } else if (ext === ".md") {
    rawHtml = await marked.parse(bytes.toString("utf8"), { async: true });
  } else {
    rawHtml = textToHtml(bytes.toString("utf8"));
  }

  const html = sanitizeHtml(rawHtml).trim();
  return {
    title: titleFromFilename(filename),
    html: html || "<p></p>",
  };
}

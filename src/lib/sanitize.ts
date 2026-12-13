import sanitizeHtmlLib from "sanitize-html";

/**
 * Tags the rich-text editor can produce. Anything else (scripts, event
 * handlers, iframes, style, images) is stripped so stored + rendered HTML is
 * safe. Runs server-side only (tRPC resolvers and file import).
 */
const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "h1",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "blockquote",
  "code",
  "pre",
  "a",
];

/** Sanitize untrusted HTML (editor output or imported files) before storing/rendering. */
export function sanitizeHtml(dirty: string): string {
  return sanitizeHtmlLib(dirty, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
    },
    // Only safe link schemes; everything else (javascript:, data:) is dropped.
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesAppliedToAttributes: ["href"],
    // Drop the contents of stripped script/style tags entirely, not just the tag.
    disallowedTagsMode: "discard",
  });
}

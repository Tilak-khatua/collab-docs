import DOMPurify from "isomorphic-dompurify";

/**
 * Tags/attributes the rich-text editor can produce. Anything else (scripts,
 * event handlers, iframes, style) is stripped so stored + rendered HTML is safe.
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

const ALLOWED_ATTR = ["href", "target", "rel"];

/** Sanitize untrusted HTML (editor output or imported files) before storing/rendering. */
export function sanitizeHtml(dirty: string): string {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    // Force links to open safely.
    ADD_ATTR: ["target"],
    ALLOWED_URI_REGEXP: /^(?:https?|mailto):/i,
  });
}

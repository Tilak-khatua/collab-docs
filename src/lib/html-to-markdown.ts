/**
 * Convert the editor's sanitized HTML into Markdown. Pure and DOM-free so it
 * runs in the browser and in tests. Handles exactly the tag set the editor can
 * produce (headings, paragraphs, lists, blockquote, code, and inline marks).
 * Underline has no Markdown equivalent, so it is kept as inline <u> HTML.
 */

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function stripParas(s: string): string {
  return s.replace(/<\/?p[^>]*>/gi, "").trim();
}

export function htmlToMarkdown(html: string): string {
  let s = html.replace(/\r?\n+/g, "");

  // Code blocks first (before inline code / tag stripping). Their decoded
  // bodies can contain literal < > that the later tag-stripper would eat, so
  // stash each fenced block behind a placeholder and restore it at the very end
  // (after the final tag-strip and entity-decode passes).
  const codeBlocks: string[] = [];
  s = s.replace(
    /<pre>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi,
    (_m, code: string) => {
      const token = `\u0000CODEBLOCK${codeBlocks.length}\u0000`;
      codeBlocks.push(`\n\`\`\`\n${decodeEntities(code).trim()}\n\`\`\`\n\n`);
      return token;
    },
  );

  // Inline marks (run before block handling so they survive inside blocks).
  s = s
    .replace(/<\/?(strong|b)>/gi, "**")
    .replace(/<\/?(em|i)>/gi, "*")
    .replace(/<a\s+[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)")
    .replace(/<code>([\s\S]*?)<\/code>/gi, "`$1`")
    .replace(/<br\s*\/?>/gi, "  \n");

  // Headings.
  s = s
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, (_m, t: string) => `# ${t.trim()}\n\n`)
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, (_m, t: string) => `## ${t.trim()}\n\n`)
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, (_m, t: string) => `### ${t.trim()}\n\n`);

  // Blockquote.
  s = s.replace(
    /<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi,
    (_m, inner: string) => `> ${stripParas(inner)}\n\n`,
  );

  // Bulleted lists.
  s = s.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_m, inner: string) => {
    const items = [...inner.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map(
      (m) => `- ${stripParas(m[1])}`,
    );
    return `${items.join("\n")}\n\n`;
  });

  // Numbered lists.
  s = s.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_m, inner: string) => {
    let n = 0;
    const items = [...inner.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map(
      (m) => `${(n += 1)}. ${stripParas(m[1])}`,
    );
    return `${items.join("\n")}\n\n`;
  });

  // Paragraphs.
  s = s.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (_m, t: string) => `${t.trim()}\n\n`);

  // Strip any leftover tags except <u>/</u> (kept as inline HTML).
  s = s.replace(/<(?!\/?u\b)[^>]+>/gi, "");

  s = decodeEntities(s);

  // Restore protected code blocks (already decoded — do not re-process them).
  s = s.replace(/\u0000CODEBLOCK(\d+)\u0000/g, (_m, i: string) => codeBlocks[Number(i)]);

  s = s.replace(/\n{3,}/g, "\n\n").trim();
  return `${s}\n`;
}

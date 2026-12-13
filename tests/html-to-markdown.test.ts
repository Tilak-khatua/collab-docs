import { describe, expect, it } from "vitest";
import { htmlToMarkdown } from "@/lib/html-to-markdown";

describe("htmlToMarkdown", () => {
  it("converts headings", () => {
    expect(htmlToMarkdown("<h1>Title</h1>")).toBe("# Title\n");
    expect(htmlToMarkdown("<h2>Sub</h2>")).toBe("## Sub\n");
    expect(htmlToMarkdown("<h3>Small</h3>")).toBe("### Small\n");
  });

  it("converts inline marks", () => {
    expect(htmlToMarkdown("<p><strong>bold</strong> and <em>italic</em></p>")).toBe(
      "**bold** and *italic*\n",
    );
  });

  it("keeps underline as inline HTML (no Markdown equivalent)", () => {
    expect(htmlToMarkdown("<p>a <u>under</u> b</p>")).toBe("a <u>under</u> b\n");
  });

  it("converts links", () => {
    expect(htmlToMarkdown('<p>See <a href="https://x.dev">site</a>.</p>')).toBe(
      "See [site](https://x.dev).\n",
    );
  });

  it("converts bulleted lists (with paragraph-wrapped items)", () => {
    const html = "<ul><li><p>one</p></li><li><p>two</p></li></ul>";
    expect(htmlToMarkdown(html)).toBe("- one\n- two\n");
  });

  it("converts numbered lists", () => {
    const html = "<ol><li>first</li><li>second</li><li>third</li></ol>";
    expect(htmlToMarkdown(html)).toBe("1. first\n2. second\n3. third\n");
  });

  it("converts blockquotes and decodes entities", () => {
    expect(htmlToMarkdown("<blockquote><p>a &amp; b</p></blockquote>")).toBe("> a & b\n");
  });

  it("keeps angle brackets inside fenced code blocks", () => {
    const html = "<pre><code>&lt;script&gt;alert(1)&lt;/script&gt;</code></pre>";
    expect(htmlToMarkdown(html)).toBe("```\n<script>alert(1)</script>\n```\n");
  });

  it("handles a full document", () => {
    const html =
      "<h1>Doc</h1><p>Intro with <strong>bold</strong>.</p><ul><li><p>x</p></li><li><p>y</p></li></ul>";
    expect(htmlToMarkdown(html)).toBe("# Doc\n\nIntro with **bold**.\n\n- x\n- y\n");
  });
});

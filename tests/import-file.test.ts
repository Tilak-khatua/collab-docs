import { describe, expect, it } from "vitest";
import {
  ImportError,
  extensionOf,
  importFile,
  titleFromFilename,
} from "@/lib/import-file";

const buf = (s: string) => Buffer.from(s, "utf8");

describe("helpers", () => {
  it("extracts lowercase extensions", () => {
    expect(extensionOf("Notes.MD")).toBe(".md");
    expect(extensionOf("report.docx")).toBe(".docx");
    expect(extensionOf("noext")).toBe("");
  });

  it("derives a readable title from the filename", () => {
    expect(titleFromFilename("quarterly_planning-notes.md")).toBe(
      "quarterly planning notes",
    );
    expect(titleFromFilename("/tmp/path/My Doc.txt")).toBe("My Doc");
  });
});

describe("importFile", () => {
  it("converts plain text into paragraphs and escapes HTML", async () => {
    const res = await importFile("note.txt", buf("first line\n\na < b & c"));
    expect(res.title).toBe("note");
    expect(res.html).toContain("<p>first line</p>");
    expect(res.html).toContain("&lt;");
    expect(res.html).toContain("&amp;");
    expect(res.html).not.toContain("<b>"); // nothing injected
  });

  it("converts markdown into rich HTML", async () => {
    const res = await importFile("doc.md", buf("# Title\n\n- one\n- two"));
    expect(res.html).toContain("<h1>Title</h1>");
    expect(res.html).toContain("<ul>");
    expect(res.html).toContain("<li>one</li>");
  });

  it("strips dangerous markup during import (XSS defense)", async () => {
    const res = await importFile(
      "evil.md",
      buf("# Hi\n\n<script>alert(1)</script><img src=x onerror=alert(2)>"),
    );
    expect(res.html).toContain("<h1>Hi</h1>");
    expect(res.html.toLowerCase()).not.toContain("<script");
    expect(res.html.toLowerCase()).not.toContain("onerror");
  });

  it("rejects unsupported extensions", async () => {
    await expect(importFile("sheet.xlsx", buf("x"))).rejects.toBeInstanceOf(ImportError);
  });

  it("rejects empty files", async () => {
    await expect(importFile("empty.txt", Buffer.alloc(0))).rejects.toBeInstanceOf(
      ImportError,
    );
  });

  it("rejects files over the size limit", async () => {
    const big = Buffer.alloc(3 * 1024 * 1024, 97); // 3 MB of 'a'
    await expect(importFile("big.txt", big)).rejects.toBeInstanceOf(ImportError);
  });
});

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

/**
 * Seeds three demo accounts and a couple of documents so the owned-vs-shared
 * distinction is visible the moment a reviewer logs in. Safe to run repeatedly.
 */
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  const db = drizzle(neon(url), { schema });

  const seedUsers = [
    { email: "ada@collabdocs.dev", name: "Ada Lovelace" },
    { email: "grace@collabdocs.dev", name: "Grace Hopper" },
    { email: "linus@collabdocs.dev", name: "Linus Torvalds" },
  ];

  console.log("Seed  upserting users…");
  for (const u of seedUsers) {
    await db.insert(schema.users).values(u).onConflictDoNothing({
      target: schema.users.email,
    });
  }

  const all = await db.select().from(schema.users);
  const byEmail = new Map(all.map((u) => [u.email, u]));
  const ada = byEmail.get("ada@collabdocs.dev");
  const grace = byEmail.get("grace@collabdocs.dev");
  if (!ada || !grace) throw new Error("Seed users missing after insert.");

  // Only seed demo documents once (keyed off a known title) to stay idempotent.
  const marker = "Welcome to Collab Docs";
  const existing = await db
    .select({ id: schema.documents.id })
    .from(schema.documents)
    .where(eq(schema.documents.title, marker));

  if (existing.length === 0) {
    console.log("Seed  creating demo documents…");
    const [welcome] = await db
      .insert(schema.documents)
      .values({
        ownerId: ada.id,
        title: marker,
        content:
          "<h1>Welcome to Collab Docs</h1>" +
          "<p>This document is <strong>owned by Ada</strong> and <em>shared with Grace</em> as an editor.</p>" +
          "<p>Try the toolbar: <strong>bold</strong>, <em>italic</em>, <u>underline</u>, headings and lists.</p>" +
          "<ul><li>Create a new document</li><li>Upload a .txt, .md or .docx file</li><li>Share it with another user</li></ul>",
      })
      .returning();

    const [notes] = await db
      .insert(schema.documents)
      .values({
        ownerId: grace.id,
        title: "Grace's planning notes",
        content:
          "<h2>Planning notes</h2>" +
          "<p>This one is owned by Grace and shared with Ada as a <strong>viewer</strong> (read-only).</p>" +
          "<ol><li>Draft the spec</li><li>Review with the team</li><li>Ship</li></ol>",
      })
      .returning();

    if (welcome) {
      await db.insert(schema.documentShares).values({
        documentId: welcome.id,
        userId: grace.id,
        role: "editor",
      });
    }
    if (notes) {
      await db.insert(schema.documentShares).values({
        documentId: notes.id,
        userId: ada.id,
        role: "viewer",
      });
    }
  } else {
    console.log("Seed  demo documents already present, skipping.");
  }

  console.log("Seed  ✓ done. Log in as any of:");
  for (const u of seedUsers) console.log(`        • ${u.email}  (${u.name})`);
}

main().catch((err: unknown) => {
  console.error("Seed  failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});

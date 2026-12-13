# Architecture note

A short account of what I prioritized, the key decisions, and the tradeoffs I
made under the timebox.

## What I optimized for

**One coherent product slice that actually works end to end**, with depth in the
four areas the brief cares about — editing, file import, sharing, and access
control — rather than thin coverage of many Google-Docs features.

Ranked priorities:

1. A **usable rich-text editing + autosave** loop (the core of the product).
2. A **correct sharing / access-control model** — the part most likely to have
   subtle bugs, so it gets the clearest code and the most tests.
3. **File import** as a real, product-relevant flow (upload → new editable doc).
4. **Deployability** — a single app that ships to one URL with minimal infra.

## Stack and why

- **Next.js (App Router) + tRPC + Drizzle + Postgres (Neon), one repo.** A single
  deploy target gives a reviewer one live URL and me one thing to ship. tRPC
  removes a whole class of client/server drift — the API is typed end to end and
  every input is validated with Zod at the boundary.
- **Neon serverless Postgres.** Real relational persistence (the sharing model is
  naturally relational: users, documents, a join table) without running a
  connection pool on serverless. Drizzle gives a typed schema and generated SQL
  migrations instead of hand-written DDL.
- **TipTap/ProseMirror** for editing. It is the mature choice for structured
  rich text and serializes cleanly to HTML.
- **Content stored as sanitized HTML.** Simple to persist, render, and import
  into (mammoth and marked both emit HTML). Every write — editor output *and*
  imported files — passes through DOMPurify with a strict tag/attribute
  allowlist, so stored content is safe to render.

## Data model

```
users(id, email unique, name, timestamps)
documents(id, owner_id → users, title, content HTML, timestamps, deleted_at)
document_shares(id, document_id → documents, user_id → users, role, created_at)
  UNIQUE(document_id, user_id)   -- re-sharing updates the existing row
```

- **Soft delete** (`deleted_at`) so a document shared with someone never hard-
  vanishes mid-review.
- **Indexes** on the foreign keys used by the dashboard queries
  (`documents.owner_id`, `document_shares.user_id`) and a unique composite index
  that both enforces one-share-per-user and backs the upsert.

## Access control

All permission logic lives in one pure function, `src/lib/access.ts`
(`resolveAccess`), kept free of DB/request concerns so it is fully unit-testable:

- **Owner** → view, edit, manage (share / rename / delete).
- **Editor** (shared) → view, edit.
- **Viewer** (shared) → view only.
- **No relationship** → no access; `get` even returns `NOT_FOUND` rather than
  `FORBIDDEN` so document existence isn't leaked.

Every tRPC procedure loads the document, resolves access, and checks the
specific capability before acting — the client is never trusted. The editor UI
reflects the same result (read-only banner, hidden toolbar, disabled title) but
the server is the enforcement point.

## Security choices

- Zod validation on every tRPC input and the upload/login route handlers.
- HTML sanitized on import and on every content save (defense in depth —
  tested with an XSS payload).
- Session is a signed, httpOnly, SameSite=Lax JWT cookie (`jose`); `Secure` in
  production. Auth secret and DB URL come from env, never committed.
- Upload size capped (2 MB) and file type allowlisted.
- Parameterized queries only (Drizzle); no raw string SQL.

## Deliberate scope cuts

- **Real-time collaborative editing (OT/CRDT).** The highest-effort Google-Docs
  feature by far. I modeled sharing and multi-user access correctly, but
  concurrent live cursors / conflict resolution is out of scope for the timebox.
  Autosave is last-write-wins per user.
- **Full auth** (signup, passwords, email verification). Seeded accounts + simple
  login keep the sharing flow demonstrable without burning time on auth plumbing.
- **Rich formatting beyond the brief** (tables, images, colors, comments).
- **Pagination.** The dashboard lists all of a user's docs; fine at demo scale,
  would need cursor pagination for real volume.

## What I'd build next with 2–4 more hours

1. **Integration tests against a real test database** for the document/sharing
   procedures (the current tests cover the pure logic; DB-level tests would cover
   the queries and upsert).
2. **Presence / "who's viewing" indicators**, then a step toward real-time via
   Yjs if warranted.
3. **Document version history** (the soft-delete + timestamp groundwork is there).
4. **Export** to Markdown / PDF.
5. **Link-based sharing** and role changes with an audit trail.

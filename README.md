# Collab Docs

A lightweight collaborative document editor — create, edit, import, and share
rich-text documents. Built as a focused product slice: depth in editing, file
import, sharing, and access control rather than shallow coverage of every
Google-Docs feature.

> **Live:** <https://collab-docs-chi.vercel.app> — sign in with any seeded
> account (`ada@collabdocs.dev`, `grace@collabdocs.dev`, `linus@collabdocs.dev`;
> no password).
>
> **Status:** deployed on Vercel + Neon Postgres and verified live end to end;
> type-checked, unit-tested (21 tests), and builds for production. Local run
> requires a Postgres connection string (free Neon database) — see **Setup**.

---

## Features

- **Documents** — create, rename inline, autosave while you type, reopen later.
- **Rich-text editing** — bold, italic, underline, H1–H3, bulleted and numbered
  lists, undo/redo. Powered by TipTap/ProseMirror; content is stored as
  sanitized HTML.
- **File import** — upload a `.txt`, `.md`, or `.docx` file to create a new
  editable document. (Other types are rejected with a clear message. Max 2 MB.)
- **Sharing** — every document has an owner. The owner can grant another user
  **Viewer** (read-only) or **Editor** (can edit) access by email, and revoke
  it. The dashboard separates **Owned by me** from **Shared with me**, and
  shared docs show the access badge.
- **Auth** — lightweight: three seeded demo accounts, pick-and-sign-in, session
  stored in a signed, httpOnly JWT cookie.
- **Export** — download any document as Markdown, or print/save it as PDF.

### Seeded accounts

| Name           | Email                   |
| -------------- | ----------------------- |
| Ada Lovelace   | `ada@collabdocs.dev`    |
| Grace Hopper   | `grace@collabdocs.dev`  |
| Linus Torvalds | `linus@collabdocs.dev`  |

The seed also creates two demo documents so the owned-vs-shared split and the
viewer/editor roles are visible immediately (a doc Ada owns + shares with Grace
as editor, and a doc Grace owns + shares with Ada as viewer).

---

## Tech stack

- **Next.js 16** (App Router) + **React 19** — one app, one deploy target.
- **tRPC v11** + **Zod** — typed, validated API with no hand-written fetch layer.
- **Drizzle ORM** + **Postgres** (Neon serverless driver) — typed schema and
  queries, generated SQL migrations.
- **TipTap 3** — rich-text editor.
- **jose** — JWT session signing.
- **mammoth** (.docx→HTML), **marked** (.md→HTML), **isomorphic-dompurify**
  (sanitize all imported + edited HTML).
- **Tailwind CSS 4**, **Vitest**, **TypeScript** (strict).

---

## Setup (local)

**Prerequisites:** Node 20+ (built on Node 26) and a Postgres database. A free
[Neon](https://neon.tech) project works out of the box.

```bash
# 1. Install
npm install

# 2. Configure environment
cp .env.example .env
#    then edit .env:
#    DATABASE_URL = your Neon/Postgres connection string
#    AUTH_SECRET  = any long random string
#    (generate one: node -e "console.log(crypto.randomUUID()+crypto.randomUUID())")

# 3. Create tables + seed demo data
npm run db:setup       # = db:migrate && db:seed

# 4. Run
npm run dev            # http://localhost:3000
```

Sign in with any seeded email (e.g. `ada@collabdocs.dev`). Open two browsers (or
a private window) signed in as different users to demonstrate the sharing flow.

### Scripts

| Script                | What it does                               |
| --------------------- | ------------------------------------------ |
| `npm run dev`         | Dev server                                 |
| `npm run build`       | Production build                           |
| `npm run start`       | Serve the production build                 |
| `npm run typecheck`   | `tsc --noEmit`                             |
| `npm test`            | Vitest unit tests                          |
| `npm run db:generate` | Generate SQL migrations from the schema    |
| `npm run db:migrate`  | Apply migrations                           |
| `npm run db:seed`     | Seed demo users + documents (idempotent)   |
| `npm run db:setup`    | Migrate then seed                          |

---

## Deployment (Vercel + Neon)

1. Create a free Postgres database on [Neon](https://neon.tech) and copy the
   connection string.
2. Push this repo to GitHub and import it into [Vercel](https://vercel.com).
3. Add environment variables in Vercel: `DATABASE_URL` and `AUTH_SECRET`.
4. Deploy. Then run the migration + seed against the production DB once:
   ```bash
   DATABASE_URL="<neon-url>" npm run db:setup
   ```
   (Or run `npm run db:setup` locally pointed at the production `DATABASE_URL`.)

The app uses Neon's serverless HTTP driver, so it runs on Vercel's serverless
functions with no connection-pool setup.

---

## Supported import types

`.txt` (wrapped into paragraphs), `.md` (rendered to rich HTML), `.docx`
(converted via mammoth). Anything else is rejected. All imported HTML is
sanitized before it is stored. Limit: 2 MB.

---

## Tests

```bash
npm test
```

Covers the logic most worth protecting (21 tests):

- **`tests/access.test.ts`** — the access-control resolver (owner / editor /
  viewer / no-access), the single source of truth for permissions.
- **`tests/import-file.test.ts`** — file import + HTML sanitization, including
  an XSS-defense case (a `<script>`/`onerror` payload is stripped).
- **`tests/html-to-markdown.test.ts`** — the HTML→Markdown export serializer.

See `ARCHITECTURE.md` for design decisions and tradeoffs, and `AI_NOTES.md` for
the AI-assisted workflow.

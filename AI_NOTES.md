# AI-native workflow note

## Tools used

- **Claude Code (Claude Opus)** — the primary assistant for this build:
  scaffolding, wiring, and the first draft of most files, driven from a terminal
  with direct file + shell access.

## Where AI materially sped things up

- **Boilerplate and wiring.** The repetitive, well-understood glue — tRPC server
  init + context + `protectedProcedure`, the React Query provider, Drizzle schema
  + relations, route handlers for auth/upload, the TipTap toolbar's repetitive
  button list — was generated fast and accurately. This is where AI earns its
  keep: I spent my attention on the model and the access logic instead.
- **Keeping a consistent shape across many files.** Generating the whole slice in
  one pass kept naming, error handling, and the design tokens consistent
  (e.g. every mutation invalidates the right query; every handler returns the
  same error JSON shape).
- **Docs.** First drafts of the README/architecture scaffolding, then edited for
  accuracy.

## What I changed or rejected from AI output

- **Pinned TypeScript to 5.9, not the latest 7.0.** The newest published
  TypeScript is the new `tsgo` compiler; too bleeding-edge for Drizzle/Vitest/
  Next tooling in a timeboxed build. Chose the proven line deliberately.
- **Removed a redundant dependency.** The first pass added
  `@tiptap/extension-underline` separately. I checked the installed package and
  confirmed StarterKit v3 already bundles underline (and accepts
  `underline: false`), so I dropped the extra dependency and used the built-in —
  fewer moving parts.
- **Made the DB client lazy.** The initial `db` threw at import time if
  `DATABASE_URL` was missing, which breaks `next build` in CI/Vercel where the
  env may not be present at build. Reworked it to connect on first use via a
  bound Proxy so the build never needs a database.
- **Verified driver assumptions instead of trusting them.** Confirmed the Neon
  HTTP driver's serverless fit and that the fetch adapter can set the session
  cookie, rather than assuming.

## How I verified correctness, UX, and reliability

- **Types:** `tsc --noEmit` passes under `strict` + `verbatimModuleSyntax`.
- **Tests:** `npm test` — 13 Vitest tests pass, covering the access-control
  resolver (owner/editor/viewer/none) and file import + sanitization, including
  an explicit XSS payload that must be stripped.
- **Build:** `next build` compiles all routes for production.
- **Migrations:** generated and reviewed the SQL (`drizzle/0000_*.sql`) by hand —
  correct tables, FKs with cascade, unique composite index for shares.
- **Security:** manually checked that every mutating procedure re-resolves access
  server-side (client never trusted) and that both import and content-save paths
  sanitize HTML.

### Not yet verified (stated honestly)

- **Live runtime against a real database.** Everything that needs a Postgres
  connection (sign-in, CRUD, sharing round-trip, upload) is written and typed but
  not yet exercised against a live DB, because that needs a Neon `DATABASE_URL`.
  The verification plan is: set `DATABASE_URL` + `AUTH_SECRET`, run
  `npm run db:setup`, then click through the two-user sharing flow — this is the
  final step before/at deployment.

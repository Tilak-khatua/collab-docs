# Submission

**Project:** Collab Docs — a lightweight collaborative document editor.

## What's included

| Item | Location |
| --- | --- |
| Source code | this repository |
| Setup & run instructions | `README.md` |
| Architecture note | `ARCHITECTURE.md` |
| AI workflow note | `AI_NOTES.md` |
| This submission summary | `SUBMISSION.md` |
| Automated tests | `tests/` (run `npm test`) |
| Database schema + migration | `src/db/schema.ts`, `drizzle/` |
| Live product URL | _add after deploy:_ `https://<your-app>.vercel.app` |
| Walkthrough video URL | _see_ `WALKTHROUGH.txt` _(add link)_ |

## Reviewer access

- **Seeded accounts** (sign in with any email, no password):
  - `ada@collabdocs.dev` (Ada Lovelace)
  - `grace@collabdocs.dev` (Grace Hopper)
  - `linus@collabdocs.dev` (Linus Torvalds)
- To see sharing: sign in as **Ada** in one browser and **Grace** in another
  (or a private window). Ada owns "Welcome to Collab Docs" and has shared it with
  Grace as an **editor**; Grace owns "Grace's planning notes" and shared it with
  Ada as a **viewer** (read-only). Each sees the doc under the correct
  "Owned by me" / "Shared with me" section.

## What is working

- Create, rename (inline), autosave, and reopen documents.
- Rich-text editing: bold, italic, underline, H1–H3, bulleted/numbered lists,
  undo/redo; stored as sanitized HTML.
- Import `.txt` / `.md` / `.docx` → new editable document (2 MB limit;
  unsupported types rejected with a clear message).
- Sharing: owner grants/revokes Viewer or Editor access by email; dashboard
  separates owned vs shared; role badges shown; read-only enforced for viewers.
- Lightweight seeded-account auth with signed httpOnly JWT session.
- Validation + error/empty/loading states across the UI.
- Passing: `tsc --noEmit`, `npm test` (13 tests), `next build`.

## What is incomplete / deliberately deprioritized

- **Real-time multi-user editing** (live cursors, conflict resolution). Sharing
  and access are modeled correctly; autosave is last-write-wins. This was the
  intentional big scope cut — see `ARCHITECTURE.md`.
- **Full auth** (signup/passwords) — seeded accounts instead.
- **Live-DB runtime verification** — the code builds, type-checks, and unit-tests
  pass; the end-to-end click-through against a live Postgres is the final step at
  deploy time (needs a Neon `DATABASE_URL`). See `AI_NOTES.md`.

## What I'd build next with 2–4 more hours

1. Integration tests for the document/sharing tRPC procedures against a real test
   database.
2. Presence / "who's viewing" indicators.
3. Document version history (soft-delete + timestamps already in place).
4. Export to Markdown / PDF.

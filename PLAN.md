# Kickoff: Shopping list app (v1, local-only, single HTML file)

## Goal

A minimal, mobile-first shopping list PWA replacing my Google Keep checklist.
One master list of all items I ever buy. At home I mark what I need; in the
store I walk through it in department order and tick things off.

## Constraints

- TypeScript only. Vite + React. No backend in v1.
- Primary target: Firefox on Android. Must work offline.
- Build output: ONE self-contained `index.html` (use `vite-plugin-singlefile`).
- Deploy to GitHub Pages via GitHub Actions on push to `main`.
- Keep dependencies minimal: TanStack DB (`@tanstack/react-db`) for data,
  plain CSS (no UI framework). Check the current TanStack DB docs for the
  IndexedDB collection API before using it, since the API is evolving.

## Data model (TanStack DB collections, persisted to IndexedDB)

All ids are client-generated UUIDs (`crypto.randomUUID()`). Every row has
`updatedAt` (ISO string) to prepare for server sync in v2.

- `tagSets`: id, key ('department' | 'location' | …), label, singleValued,
  sortOrder, ui (small JSON hints, e.g. `{ groupsView: 'shopping' }`)
- `tags`: id, tagSetId, label, sortOrder
- `items`: id, name (unique, case-insensitive), needed (bool), lastBought?
- `itemTags`: itemId, tagId, tagSetId, position (order within that tag,
  e.g. shelf order inside a location). One tag per tagSet if singleValued.
- `locationChecks`: tagId, lastChecked

Seed two tag sets: `department` (groups the shopping view, sorted by walking
route) and `location` (groups home + check views).
Put ALL collection definitions in `src/data/collections.ts` and keep
components unaware of storage, because in v2 these become QueryCollections
backed by a Cloudflare Workers + D1 server. UI code should not change then.

## Screens (bottom tab bar: Home · Shop)

1. **Home**: all items grouped by location (tag order, then position).
   Tap an item to toggle `needed`. Needed items are clearly highlighted.
   Each location header has a "Check" button.
2. **Check mode** (per location): only that location's items as big toggles
   meaning "missing". Done → sets `needed` for the toggled items, writes
   `lastChecked`, returns to Home. Show "last checked X days ago" on headers.
3. **Shop**: only needed items, grouped by department in route order.
   Tap = bought → `needed=false`, `lastBought=now`. Show an undo toast
   (5 s) instead of confirmations. Items without a department go last.
4. **Quick add** (sticky input on Home and Shop): autocomplete over existing
   names. Picking an existing item sets `needed=true`. A new name creates
   the item as needed and opens a small sheet to pick department + location
   (both optional, can be skipped).
5. **Edit item** (long-press or ⋯ button): rename, change tags, move up/down
   within its location, delete (with undo).
6. **Manage** (from a settings icon): rename/reorder/add/delete tags per tag
   set using up/down buttons. JSON export (download) and import (replace all).

## UX rules

- Touch targets ≥ 48px, generous row height, no drag-and-drop in lists
  (accidental moves were my main pain with Keep).
- Undo instead of confirm dialogs, everywhere.
- Instant optimistic UI; nothing should ever wait on storage.
- Mobile portrait first; must look fine at 360px width.
- Add a web app manifest so it can be added to the home screen.

## Seed data

Create `src/data/seed.json` with a small example (about 15 items, 5 departments,
4 locations). I will replace it with my real list later. Load the seed only
when the database is empty.

## Out of scope for v1

Server/sync, auth, photo recognition, tag hierarchies, multiple lists.

## Milestones (one commit or PR each)

1. Project scaffold, single-file build, GitHub Pages deploy workflow, README.
2. Data layer: collections, seed loading, export/import + Vitest unit tests
   for the grouping/sorting queries.
3. Home + Shop views with quick add.
4. Check mode and edit item.
5. Manage screen, manifest, polish.

After each milestone: run typecheck, tests and build; tell me what to test
on my phone.

## Changes since kickoff

The brief above is kept as written; these decisions came later and win
where they differ.

- **Check mode removed** (screen 2, `locationChecks`, "last checked" headers):
  it duplicated Home without amounts or editing. Home instead has a jump bar
  under the quick-add field: one chip per location (with a count of needed
  items) that scrolls to that section. Old backups with `locationChecks`
  still import; the field is ignored.
- **Amounts and units**: `items.qty` + `items.unit` (fixed unit keys), sticky
  across purchases; quick add parses "2 Milch", "500 g Mehl", "Butter 6".
- **Languages**: UI in English and German; first run asks for the language
  and offers an example list (DE curated from the real Keep list, EN
  translation). Locations: Kühlschrank, Tiefkühler, Vorratsschrank.
- **Tooling**: oxlint + oxfmt (TypeScript 7), Playwright E2E in Chromium and
  Firefox, CI on every push, deploy to Pages from `main`.

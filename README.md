# Hamster 🐹

A minimal, mobile-first shopping list PWA. One master list of everything you
buy: at home you mark what you need, in the store you walk through it in
department order and tick things off. It replaces a Google Keep checklist.

- Vite + React + TypeScript + Tailwind CSS, TanStack DB persisted to IndexedDB
- No backend (v1); all data lives in the browser
- Builds to a single self-contained `dist/index.html`

## Try it

**👉 https://toubsen.github.io/hamster/**

Open it on your phone in any modern browser, pick a language and start with the example list. Use **Add to
Home screen** / **Install** to get an app icon; after the first visit it also
works offline. Everything stays on your device: there is no server and no
account, so use Manage → Export JSON for backups.

## Features

- **Home**: every item, grouped by where it lives at home (location) or, via
  the switch in the title row, by department; A–Z inside each group. Long
  groups (more than 12 items) get sub-headers: by the other tag set
  (departments inside a location and vice versa), by letter, or off. Tap to
  put it on the list; needed items are highlighted. A jump bar under the
  input field scrolls to a section, shows how many items there are needed
  and marks the section you are in. **Clear list** takes everything off the
  list at once (with undo), e.g. when it has gone stale.
- **Shop**: only needed items, grouped by store department in your walking
  route; items without a department come last. Tap = bought, with a 5 s undo.
- **Quick add** (Home and Shop): autocomplete over all items; understands
  amounts like "2 Milch", "500 g Mehl", "Butter 6". A new name opens a small
  sheet to pick department and location (optional).
- **Edit** (long-press or ⋯): rename, amount and unit, tags, delete.
- **Back button**: closes sheets, Manage and the Shop tab (in that order)
  before leaving the app.
- **Manage** (⚙): rename, reorder, add and delete departments/locations;
  sub-grouping of long Home sections; language; JSON export and import;
  delete all data (type DELETE to confirm) to start over from the welcome
  screen.
- Undo instead of confirmation dialogs everywhere; no drag-and-drop (no
  accidental reordering); works offline; English and German.

## Data model

TanStack DB collections, persisted to IndexedDB. All ids are client-side
UUIDs and every row has `updatedAt`, ready for server sync.

- `tagSets`: `key` (`department`, `location`), `label`, `singleValued`,
  `sortOrder`, `ui` hints (`groupsView: 'shopping' | 'home'`)
- `tags`: `tagSetId`, `label`, `sortOrder` (department order = walking route)
- `items`: `name` (unique, case-insensitive), `needed`, `qty?`, `unit?`
  (amount for next time, kept after buying), `lastBought?`
- `itemTags`: `itemId`, `tagId`, `tagSetId`, `position` (stored but
  unused: items sort A–Z); one tag per single-valued tag set

## Roadmap

- **Next step: TanStack Start.** Move the app onto TanStack Start (deployed
  to Cloudflare Workers) to get server functions and routing. This ends the
  single-file, static-only build.
- **v2 sync** on top of that: Cloudflare D1 behind the server functions. The
  collections become server-backed; the UI should not change.
- Not planned for now: accounts, photo recognition, tag hierarchies,
  multiple lists.

## Develop

```sh
npm install
npm run dev        # dev server (add --host to open it from your phone on the LAN)
npm run typecheck
npm test
npm run build      # -> dist/index.html
npm run lint       # oxlint (type-aware, warnings fail)
npm run format     # oxfmt (format:check in CI)
npm run test:e2e   # Playwright against the production build (run `npm run build` first)
npm run check      # lint + format check + typecheck + unit tests + build
```

Linting uses [oxlint](https://oxc.rs) with type-aware rules, because
typescript-eslint does not support TypeScript 7 yet. Formatting uses
oxfmt (Prettier-compatible output, config in `.oxfmtrc.json`). E2E tests run in
Chromium and Firefox on a 360px touch viewport; locally
`npx playwright test --project=chromium` is enough.

## CI

`.github/workflows/ci.yml` runs on every push and on PRs from forks:
lint, format check, typecheck, unit tests and build, then the E2E suite in
Chromium and Firefox against the built `dist/`. On `main` the same `dist/` is
deployed to GitHub Pages once everything is green.

## Structure

```
src/data/collections.ts  the ONLY storage-aware module (TanStack DB + IndexedDB)
src/data/actions.ts      all writes (optimistic; destructive ones return undo)
src/data/hooks.ts        read-side React hooks used by components
src/data/queries.ts      pure grouping/sorting logic (unit tested)
src/data/seeds/*.json    first-run example lists per language (empty DB only)
src/data/backup.ts       JSON export/import format + validation
src/i18n/                UI strings (en.ts is the reference, de.ts must match)
src/ui/                  screens and components (Tailwind); shared controls in kit.tsx
src/styles.css           Tailwind theme tokens (colours, light/dark, type scale)
public/                  manifest, icons, service worker (offline)
scripts/                 seed-from-backup.mjs, render-icons.mjs (PNGs from public/icon.svg)
```

In v2 the collections become server-backed QueryCollections; only
`collections.ts` should need to change.

## Seed data & languages

On first start (empty database) Hamster asks for a language and offers the
example list for it, or an empty list with just the departments/locations.
Example lists live in `src/data/seeds/<lang>.json` (DE is exported from the
owner's own Hamster list, EN is a translation). To refresh DE from a backup
(Manage → Export JSON): `node scripts/seed-from-backup.mjs backup.json >
src/data/seeds/de.json`, then update EN item by item in the same order. The UI language can be changed later under
Manage; that only changes the app's texts, not item or tag names.

To add a language: copy `src/i18n/de.ts` (TypeScript enforces every key),
register it in `src/i18n/index.tsx`, add `src/data/seeds/<lang>.json` and
register it in `src/data/seed.ts`.

Seed format (optional `qty` and `unit`, one of g, kg, ml, l, pack, bottle,
jar, can; no unit = pieces): Each item may name a tag per tag set by its key,
e.g. `{ "name": "Milk", "department": "Dairy", "location": "Fridge", "qty": 2 }`.
Tag order in the file is the initial sort order (departments = walking
route). The seed is only used when the local database is empty; on an
existing install use Manage → Import instead.

## Deploy

The CI workflow publishes `dist/` to GitHub Pages on every green push to
`main`. GitHub's Pages step is occasionally flaky: the deploy retries once
by itself after a minute. If it still fails (e.g. during a GitHub incident),
re-run the failed job once GitHub has recovered, or start a fresh run from
**Actions → CI → Run workflow** on `main`. Each attempt uploads its own
`github-pages-<attempt>` artifact, so re-runs no longer trip over the
previous attempt's upload.

One-time setup: in the repo on GitHub go to **Settings → Pages → Build and
deployment → Source** and choose **GitHub Actions**.

The app itself is a single self-contained `index.html`. Next to it the build
ships `manifest.webmanifest`, the icons and `sw.js` (a tiny service worker):
browsers require those as separate files for "Add to Home screen" and for
offline start.

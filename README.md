# Hamster 🐹

A minimal, mobile-first shopping list PWA. One master list of everything you
buy: at home you mark what you need, in the store you walk through it in
department order and tick things off. See [PLAN.md](PLAN.md) for the full brief.

- Vite + React + TypeScript, TanStack DB persisted to IndexedDB
- No backend (v1); all data lives in the browser
- Builds to a single self-contained `dist/index.html`

## Develop

```sh
npm install
npm run dev        # dev server (add --host to open it from your phone on the LAN)
npm run typecheck
npm test
npm run build      # -> dist/index.html
npm run check      # all three
```

## Structure

```
src/data/collections.ts  the ONLY storage-aware module (TanStack DB + IndexedDB)
src/data/actions.ts      all writes (optimistic; destructive ones return undo)
src/data/hooks.ts        read-side React hooks used by components
src/data/queries.ts      pure grouping/sorting logic (unit tested)
src/data/seed.json       first-run example data (loaded only into an empty DB)
src/data/backup.ts       JSON export/import format + validation
src/ui/                  screens and components, plain CSS in src/styles.css
public/                  manifest, icons, service worker (offline)
```

In v2 the collections become server-backed QueryCollections; only
`collections.ts` should need to change.

## Seed data

Edit `src/data/seed.json`. Each item may name a tag per tag set by its key,
e.g. `{ "name": "Milk", "department": "Dairy", "location": "Fridge" }`.
Tag order in the file is the initial sort order (departments = walking
route). The seed is only used when the local database is empty; on an
existing install use Manage → Import instead.

## Deploy

`.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub Pages on
every push to `main`.

One-time setup: in the repo on GitHub go to **Settings → Pages → Build and
deployment → Source** and choose **GitHub Actions**.

The app itself is a single self-contained `index.html`. Next to it the build
ships `manifest.webmanifest`, the icons and `sw.js` (a tiny service worker):
browsers require those as separate files for "Add to Home screen" and for
offline start.

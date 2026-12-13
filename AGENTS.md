# AGENTS.md

Guidance for coding agents working on Hamster. Read [README.md](README.md)
(features, data model, structure, commands) first.

## Constraints

- Mobile browsers, portrait first, must work offline.
- TypeScript, Vite + React, TanStack DB. Keep runtime dependencies minimal;
  ask before adding one.
- Styling is Tailwind v4 (`@tailwindcss/vite`), utility classes in the
  components. No other CSS frameworks or CSS-in-JS.
- No backend in v1, so the build is **one self-contained `index.html`**
  (plus manifest, icons and service worker). The planned next step is
  **TanStack Start** (on Cloudflare Workers, then D1 for sync), which will
  replace the single-file build; keep code portable to it (no reliance on
  the single-file setup beyond `vite.config.ts`).
- Out of scope unless the owner asks: accounts/auth, photo recognition, tag
  hierarchies, multiple lists.

## Before you push

Run `npm run check` (lint, format check, typecheck, unit tests, build). For
UI changes also `npm run build && npx playwright test --project=chromium`.
CI runs the same plus E2E in Firefox, then deploys `main` to GitHub Pages.
Run `npm run format` (oxfmt) instead of hand-formatting.

## Architecture rules

- **Storage lives only in `src/data/collections.ts`.** In v2 the collections
  become server-backed QueryCollections (Cloudflare Workers + D1). Components
  read via hooks in `src/data/hooks.ts` and write via `src/data/actions.ts`;
  never import collections in `src/ui/`.
- **Writes are optimistic and synchronous** (`collection.insert/update/delete`
  in `actions.ts`), each wrapped in `track()`. Bulk replacement
  (`importSnapshot`) awaits `settled()` first, otherwise pending optimistic
  writes resurface on top of the imported data.
- **Undo, never confirm.** Destructive actions return an `Undo` function; the
  UI shows it in the toast (`useToast()(message, undo)`).
  The one exception is `deleteAllData` (Manage → Delete all data): no undo,
  gated by a sheet where the user types a word (`DeleteAllSheet`).
- **Pure logic goes in `src/data/queries.ts` / `amount.ts`** and gets unit
  tests. Grouping/sorting must stay pure (arrays in, groups out).
- Every row has `updatedAt` (ISO) and client UUIDs, for v2 sync. Keep new
  fields optional so old backups still import (`parseBackup` drops malformed
  values instead of failing).
- Rows read from collections carry virtual `$key`, `$origin`, … props; strip
  them with `plain()` before export or re-insert.
- `items.qty`/`unit` mean "amount for next time" and are **sticky**: buying
  keeps them. `unit` is a fixed key (`UnitKey`); display names come from i18n.

## UX rules (enforced in review)

- Touch targets ≥ 48px, no drag-and-drop anywhere, must fit 360px width
  (E2E checks horizontal overflow).
- Instant UI; nothing waits on storage after startup.
- Screens and sheets go through `useNavigation()` (`src/ui/navigation.ts`):
  `open(patch)` pushes a history entry, `close(fallback)` goes back one, so
  the system Back button closes them. Don't keep screen state in `useState`.
- Every `<button>` declares `type` (lint rule `react/button-has-type`).

## Styling

- Design tokens live in the `@theme` block of `src/styles.css`: the default
  palette is cleared, so only the app's colours exist (`bg`, `surface`,
  `ink`, `muted`, `line`, `accent`, `needed`, `danger`, …). Dark mode
  overrides the same variables in `@layer base`; components need no `dark:`.
  `--spacing` is 4px (`p-3` = 12px, `min-h-12` = 48px); root font is 17px.
- Repeated controls are components in `src/ui/kit.tsx` (`Button`,
  `IconButton`, `Chip`, `TextInput`, `Field`, `SectionHeader`, `Card`, …),
  not `@apply`. They give the 48px touch sizes; use them before writing new
  button styles.
- `className` overrides on kit components don't merge conflicting
  utilities; mark the override with `!` (e.g. `text-base!`).
- E2E tests select by role, label or `data-testid`, never by class name.

## i18n

- `src/i18n/en.ts` is the reference; other languages are typed as
  `Messages`, so a missing key fails typecheck. No UI string literals in
  components: add a key (functions for plurals/interpolation).
- Data layer returns codes, not text (e.g. `RenameError`), the UI phrases them.
- Example lists: `src/data/seeds/{de,en}.json` are aligned item by item (same
  order, same departments/locations); a test checks this. DE is the owner's
  real list, generated from a backup with `scripts/seed-from-backup.mjs`
  (EN translated by hand, same order). Seeds load only into an empty database
  (first-run welcome screen). Tests use `src/data/test-seed.json`, not the
  shipped seeds, so the seeds can change freely.

## Tooling gotchas

- **TypeScript 7** (native compiler): typescript-eslint does not support it,
  hence **oxlint** (`--type-aware` via `oxlint-tsgolint`) + **oxfmt**. Don't
  add ESLint/Prettier back.
- **TanStack DB is a pinned RC** (`@tanstack/react-db` exact version). The
  API moves; check the docs shipped in `node_modules/@tanstack/db/skills/`
  and the `.d.ts` files rather than memory. IndexedDB support is built into
  `@tanstack/db` (`createIndexedDB`, `indexedDBCollectionOptions`);
  `collections.ts` uses top-level await.
- Unit/integration tests run in Node with `fake-indexeddb` (see
  `src/test-setup.ts`); `actions.test.ts` exercises the real collections.
- E2E: each test gets a fresh browser context = empty IndexedDB = welcome
  screen; use `start(page, lang)` from `e2e/helpers.ts`. Projects use a 360px
  touch viewport; with `hasTouch`, mouse down/up does not trigger the
  long-press, so `longPress()` dispatches touch pointer events.
- `@playwright/test` is pinned to match the browsers preinstalled in the
  cloud dev container; CI installs its own browsers. Bumping it locally may
  need `npx playwright install`.
- Build output is one self-contained `index.html` (`vite-plugin-singlefile`)
  plus `public/` files (manifest, icons, `sw.js`). The service worker is
  network-first with a 3 s timeout, so deploys reach users without bumping
  the cache name; bump `CACHE` in `sw.js` only when its asset list changes.
- `base: './'` in Vite: the app is served from `/hamster/` on Pages; keep all
  asset and manifest paths relative.
- App icons: `public/icon.svg` is the only source. After editing it run
  `node scripts/render-icons.mjs` to regenerate the PNGs (incl. the
  full-bleed `apple-touch-icon` and the maskable one, art scaled into the
  safe zone); commit both.

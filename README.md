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

## Deploy

`.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub Pages on
every push to `main`.

One-time setup: in the repo on GitHub go to **Settings → Pages → Build and
deployment → Source** and choose **GitHub Actions**.

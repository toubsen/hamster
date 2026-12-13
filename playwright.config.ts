import { defineConfig } from '@playwright/test'

const phone = { viewport: { width: 360, height: 780 }, hasTouch: true }

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173/',
    trace: 'retain-on-failure',
  },
  // Tests run against the production build (single index.html + service worker).
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', ...phone } },
    // Primary target is Firefox (Android); desktop Firefox shares the engine.
    { name: 'firefox', use: { browserName: 'firefox', ...phone } },
  ],
})

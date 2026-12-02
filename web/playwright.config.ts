import { defineConfig, devices } from '@playwright/test'

// End-to-end tests against a separate stack: API on :3100 (database sogo_e2e,
// docker compose profile "e2e") and Vite on :5174. Your dev data is never touched.
const CI = Boolean(process.env.CI)

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  retries: CI ? 1 : 0,
  reporter: CI ? 'github' : 'list',
  timeout: 45_000,
  // README screenshots only run with `npm run screenshots`.
  grepInvert: process.env.SCREENSHOTS ? undefined : /@screenshots/,
  use: {
    baseURL: 'http://localhost:5174',
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    trace: 'retain-on-failure',
    // Local runs use the installed Chrome; CI installs Playwright's Chromium.
    ...(CI ? {} : { channel: 'chrome' }),
  },
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'], ...(CI ? {} : { channel: 'chrome' }) } }],
  webServer: {
    command: 'npx vite --port 5174 --strictPort',
    url: 'http://localhost:5174',
    reuseExistingServer: !CI,
    env: { VITE_API_URL: process.env.E2E_API_URL ?? 'http://localhost:3100' },
  },
})

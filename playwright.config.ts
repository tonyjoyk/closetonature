// Playwright runs against the built site (dist/) served by `astro preview` under the real base path.
// Build first: SITE_BASE=/closetonature/ npm run build
// Chromium comes from PLAYWRIGHT_BROWSERS_PATH (preinstalled in the sandbox; installed by the workflow in CI).
import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PREVIEW_PORT ?? 4321);
const BASE = process.env.SITE_BASE ?? '/closetonature/';
const ORIGIN = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: 'tests',
  testMatch: ['e2e/**/*.spec.ts', 'a11y/**/*.spec.ts', 'visual/**/*.spec.ts', 'perf/**/*.spec.ts'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: `${ORIGIN}${BASE}`,
    trace: 'retain-on-failure',
    viewport: { width: 1280, height: 720 },
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
  },
  webServer: {
    // --ignore-lock keeps the server in the foreground (Astro 7 backgrounds it when it detects an agent).
    command: `npx astro preview --ignore-lock --host 127.0.0.1 --port ${PORT}`,
    url: `${ORIGIN}${BASE}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    { name: 'e2e', testMatch: 'e2e/**/*.spec.ts', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
    { name: 'a11y', testMatch: 'a11y/**/*.spec.ts', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
    {
      name: 'visual',
      testMatch: 'visual/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 }, contextOptions: { reducedMotion: 'reduce' } },
    },
    { name: 'perf', testMatch: 'perf/**/*.spec.ts', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
  ],
});

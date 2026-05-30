import { defineConfig, devices } from '@playwright/test';

// `npm start` runs `next start -p 5000`, so the managed web server and the
// default baseURL must target port 5000. Override both with
// PLAYWRIGHT_BASE_URL to smoke-test an already-running deployment.
const DEFAULT_BASE_URL = 'http://127.0.0.1:5000';

export default defineConfig({
  testDir: './tests/smoke',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? DEFAULT_BASE_URL,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: 'npm start',
        url: DEFAULT_BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});

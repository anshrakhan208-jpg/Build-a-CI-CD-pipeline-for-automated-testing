import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  // Every test gets its own fresh browser context (clean cookies + localStorage),
  // so tests are independent and can run in any order or in parallel.
  fullyParallel: true,
  forbidOnly: isCI,
  // No retries: a failed assertion must fail the job straight away.
  retries: 0,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 10_000 },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
    ['junit', { outputFile: 'reports/junit.xml' }],
  ],

  use: {
    baseURL: 'https://www.saucedemo.com',
    headless: true,
    // Diagnostics kept only for failed tests (attached to the HTML report too).
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});

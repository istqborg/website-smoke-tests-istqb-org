import { defineConfig, devices } from '@playwright/test';
import { currentTarget, resolveBaseUrl } from './src/env/targets';

const target = currentTarget();
const BASE_URL = resolveBaseUrl(target);
const isCI = !!process.env.CI;

export default defineConfig({
  globalSetup: './src/scan/global-setup.ts',
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  // Page tests only read the scan made once in globalSetup, so a retry re-reads the same data.
  retries: 0,
  workers: isCI ? 2 : undefined,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // In CI the JSON results feed the Slack summary (scripts/slack-summary.mjs).
  reporter: isCI
    ? [['list'], ['github'], ['html', { open: 'never' }], ['json', { outputFile: 'results.json' }]]
    : [['list'], ['html', { open: 'never' }]],
  metadata: { targetEnv: target.name, baseURL: BASE_URL },
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});

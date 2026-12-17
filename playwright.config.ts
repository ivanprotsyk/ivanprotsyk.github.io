import { defineConfig, devices } from '@playwright/test';

const base = `/${(process.env.BASE_PATH ?? '').replace(/^\/|\/$/g, '')}/`.replace('//', '/');
const baseURL = `http://localhost:4321${base}`;

export default defineConfig({
  testDir: 'tests',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]],
  use: { baseURL, trace: 'on-first-retry' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /page\.spec/ },
  ],
  // Keeps the server in the foreground when a coding agent runs the tests.
  webServer: { command: 'npm run preview', url: baseURL, env: { ASTRO_PREVIEW_BACKGROUND: '1' }, reuseExistingServer: !process.env.CI },
});

import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  ...(isCI ? { workers: 2 } : {}),
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'en-US',
    trace: 'retain-on-failure',
  },
  projects: [
    // Desktop 1280 px on the three engines behind current Chrome, Edge, Firefox and Safari.
    { name: 'chromium-1280', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'firefox-1280', use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 800 } } },
    { name: 'webkit-1280', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 800 } } },
    // Narrow phone width (Definition of Done #3).
    { name: 'chromium-360', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 800 } } },
  ],
  // Tests run against the production build, so the Content Security Policy is in force.
  webServer: {
    command: 'npm run build && npm run preview',
    url: `http://localhost:${PORT}`,
    // Always build fresh: reusing a running preview could test a stale dist/.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

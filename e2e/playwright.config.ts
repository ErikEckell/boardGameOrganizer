import { defineConfig } from '@playwright/test';

const APP_URL = 'http://localhost:4173';
const API_HEALTH_URL = 'http://127.0.0.1:8000/api/health';

const PYTHON_PATH =
  process.platform === 'win32' ? '.venv\\Scripts\\python.exe' : '.venv/bin/python';

const isContinuousIntegration = Boolean(process.env.CI);

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isContinuousIntegration,
  // The database is far away, so a flow with many steps takes a while.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  use: {
    baseURL: APP_URL,
    locale: 'es',
    trace: 'retain-on-failure',
    // Edge comes with Windows, so nothing has to be downloaded there.
    ...(process.platform === 'win32' ? { channel: 'msedge' } : {}),
  },
  projects: [
    {
      name: 'phone',
      use: {
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
  ],
  // They never reuse a server that is already running, because it could have real data.
  webServer: [
    {
      command: `${PYTHON_PATH} -m tests.browser_server`,
      cwd: '../backend',
      url: API_HEALTH_URL,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    },
    {
      command: 'npx vite build && npx vite preview --strictPort',
      cwd: '../frontend',
      url: APP_URL,
      reuseExistingServer: false,
    },
  ],
});

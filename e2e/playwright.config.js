import { defineConfig, devices } from '@playwright/test';
import { DATABASE_URL, JWT_SECRET, ADMIN_ID, API_PORT, WEB_PORT, API_URL, WEB_URL } from './support/env.js';

export default defineConfig({
  testDir: './tests',
  globalSetup: './support/global-setup.js',
  // Every test starts from an empty database, and they all share the one.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node dev-server.js',
      cwd: '../backend',
      url: `${API_URL}/health`,
      env: {
        DATABASE_URL, DIRECT_URL: DATABASE_URL, JWT_SECRET, PORT: String(API_PORT), ADMIN_USER_IDS: String(ADMIN_ID),
      },
      // Never borrow a server that is already up: it may be on production.
      reuseExistingServer: false,
    },
    {
      command: `npx vite --port ${WEB_PORT} --strictPort`,
      cwd: '../frontend',
      url: WEB_URL,
      env: { VITE_API_ROOT_URL: API_URL, VITE_GOOGLE_CLIENT_ID: 'system-test-client' },
      reuseExistingServer: false,
    },
  ],
});

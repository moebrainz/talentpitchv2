import { defineConfig } from '@playwright/test';

const database =
  process.env.E2E_DATABASE_URL ?? 'postgresql://unboxtalent:unboxtalent@localhost:5436/unboxtalent_e2e';
process.env.E2E_DATABASE_URL = database;

/** Runs against the production build with its own database. Build first, and leave ports 3000 and 4000 free. */
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:3000',
    locale: 'en-NG',
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Lets a machine use a browser it already has instead of downloading one.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: [
    {
      command: 'node ../web/e2e/prepare.mjs && node dist/main.js',
      cwd: '../api',
      url: 'http://localhost:4000/api/v1/health/ready',
      timeout: 90_000,
      env: {
        NODE_ENV: 'development',
        DATABASE_URL: database,
        WEB_URL: 'http://localhost:3000',
        AUTH_SECRET: 'e2e-only-auth-secret-0123456789abcdefgh',
        SIGNING_SECRET: 'e2e-only-signing-secret-0123456789abcd',
        DEMO_PASSWORD: 'sample-password-1',
        STORAGE_DRIVER: 'local',
        LOCAL_STORAGE_DIR: '.storage/e2e',
        RATE_LIMIT_FACTOR: '100',
        LOG_LEVEL: 'warn',
      },
    },
    {
      command: 'pnpm exec next start -p 3000',
      url: 'http://localhost:3000/robots.txt',
      timeout: 60_000,
      // Wins over a local .env, so the tests always see the site as it is without test mode.
      env: { API_URL: 'http://localhost:4000', TEST_MODE: 'false' },
    },
  ],
});

import {
  defineConfig,
  devices,
} from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',

  fullyParallel: true,

  forbidOnly: Boolean(process.env.CI),

  retries: process.env.CI ? 2 : 0,

  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],

  use: {
    baseURL: 'http://127.0.0.1:5173',

    trace: { mode: 'retain-on-failure', screenshots: false },

    screenshot: 'off',
  },

  projects: [
    {
      name: 'chromium',

      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],

  webServer: [
    {
      command: 'npm run build -w @s3t/shared && npm run build -w @s3t/api && node apps/api/dist/server.js',
      url: 'http://127.0.0.1:3000/api/v2/health',
      env: { NODE_ENV: 'test', MONGODB_URI: '', DATABASE_URL: '' },
      reuseExistingServer: false,
      timeout: 120000,
    },
    {
      command: 'npm run dev -w @s3t/web',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: false,
      timeout: 120000,
    },
  ],
});

import { defineConfig, devices } from '@playwright/test';
import { config } from 'dotenv';
config({ path: '.local/test.env' });
const databaseUrl = process.env.TEST_DATABASE_URL;
const mongoUrl = process.env.TEST_MONGODB_URI;
if (!databaseUrl || !mongoUrl || !new URL(databaseUrl).pathname.endsWith('_test') || !new URL(mongoUrl).pathname.endsWith('_test')) {
  throw new Error('Authentication E2E requires dedicated _test database URLs');
}

export default defineConfig({
  testDir: './tests/auth-e2e', fullyParallel: false, workers: 1,
  forbidOnly: Boolean(process.env.CI), retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report/auth', open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:5174', screenshot: 'off',
    trace: { mode: 'retain-on-failure', screenshots: false },
  },
  projects: [{ name: 'chromium-auth', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npx firebase emulators:start --only auth --project demo-s3t-pulse --config firebase.json',
      url: 'http://127.0.0.1:9099/emulator/v1/projects/demo-s3t-pulse/config',
      env: { CI: 'true' }, reuseExistingServer: false, timeout: 120000,
    },
    {
      command: 'npm run build -w @s3t/shared && npm run build -w @s3t/api && node apps/api/dist/server.js',
      url: 'http://127.0.0.1:3001/api/v2/health', reuseExistingServer: false, timeout: 120000,
      env: {
        NODE_ENV: 'test', PORT: '3001', CLIENT_ORIGIN: 'http://127.0.0.1:5174',
        DATABASE_URL: databaseUrl, MONGODB_URI: mongoUrl,
        FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099', FIREBASE_PROJECT_ID: 'demo-s3t-pulse',
        FIREBASE_CLIENT_EMAIL: '', FIREBASE_PRIVATE_KEY: '',
      },
    },
    {
      command: 'npm run dev -w @s3t/web -- --port 5174',
      url: 'http://127.0.0.1:5174', reuseExistingServer: false, timeout: 120000,
      env: {
        S3T_API_PROXY_TARGET: 'http://127.0.0.1:3001',
        VITE_FIREBASE_API_KEY: 'demo-api-key', VITE_FIREBASE_AUTH_DOMAIN: 'demo-s3t-pulse.firebaseapp.com',
        VITE_FIREBASE_PROJECT_ID: 'demo-s3t-pulse', VITE_FIREBASE_APP_ID: 'demo-app-id',
        VITE_FIREBASE_AUTH_EMULATOR_URL: 'http://127.0.0.1:9099',
      },
    },
  ],
});

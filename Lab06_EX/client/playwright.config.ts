import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],

  use: {
    baseURL: "http://localhost:5173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],

  webServer: {
    command: "node node_modules/vite/bin/vite.js --host localhost --port 5173 --strictPort",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    // Synthetic, non-secret configuration: the feed API is mocked per test.
    env: {
      VITE_API_URL: "http://localhost:5000",
      VITE_FIREBASE_API_KEY: "fake-api-key",
      VITE_FIREBASE_AUTH_DOMAIN: "demo-lab6.firebaseapp.com",
      VITE_FIREBASE_PROJECT_ID: "demo-lab6",
      VITE_FIREBASE_STORAGE_BUCKET: "demo-lab6.appspot.com",
      VITE_FIREBASE_MESSAGING_SENDER_ID: "123456",
      VITE_FIREBASE_APP_ID: "1:123456:web:abcdef",
      VITE_PUSHER_KEY: "test-key",
      VITE_PUSHER_CLUSTER: "ap1",
    },
  },
});

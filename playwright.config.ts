import { defineConfig } from "@playwright/test";

const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "local-test-publishable-key",
  CI: "1",
};

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://127.0.0.1:3000",
    viewport: { width: 390, height: 844 },
  },
  webServer: [
    {
      command: "node scripts/local-supabase.mjs",
      url: "http://127.0.0.1:54321/auth/v1/health",
      timeout: 60_000,
      reuseExistingServer: false,
    },
    {
      command: "npx next dev --hostname 127.0.0.1 --port 3000",
      url: "http://127.0.0.1:3000",
      timeout: 120_000,
      reuseExistingServer: false,
      env,
    },
  ],
});

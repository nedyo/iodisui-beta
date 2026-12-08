import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  reporter: [["list"]],
  use: { baseURL: "http://127.0.0.1:3100" },
  projects: [{ name: "chromium", use: { browserName: "chromium", launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined } } }],
  webServer: { command: "pnpm start", url: "http://127.0.0.1:3100", reuseExistingServer: !process.env.CI, timeout: 60_000 },
});

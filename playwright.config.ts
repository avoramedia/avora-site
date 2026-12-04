import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://localhost:3123", launchOptions: { executablePath: process.env.CHROME_PATH || undefined } },
  webServer: { command: "npx next start -p 3123", url: "http://localhost:3123", reuseExistingServer: true },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
});

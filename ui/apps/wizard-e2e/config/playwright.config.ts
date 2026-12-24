import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "../tests",
  outputDir: "../test-results",
  reporter: [
    ["html", { open: "never", outputFolder: "../playwright-report" }],
    ["list"],
  ],
  timeout: 120_000,
  retries: 0,
  workers: 1,
  use: {
    baseURL: process.env.WIZARD_URL || "https://localhost:3443",
    actionTimeout: 15_000,
    ignoreHTTPSErrors: true,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    viewport: { width: 1920, height: 1080 },
  },
  projects: [
    {
      name: "chromium",
      testIgnore: ["**/deploy-demo.spec.ts", "**/fill-demo-params.spec.ts"],
      use: { browserName: "chromium" },
    },
    {
      name: "demo",
      testMatch: ["**/deploy-demo.spec.ts"],
      use: { browserName: "chromium" },
    },
    {
      name: "recording",
      testMatch: ["**/fill-demo-params.spec.ts"],
      use: { browserName: "chromium" },
    },
  ],
});

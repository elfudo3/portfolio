import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4330";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 3,
  use: { baseURL, reducedMotion: "reduce", trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    {
      name: "webkit",
      testIgnore: "**/visual.spec.ts",
      use: { browserName: "webkit" },
    },
    {
      name: "firefox",
      testIgnore: "**/visual.spec.ts",
      use: { browserName: "firefox" },
    },
  ],
  webServer: {
    command: "pnpm preview --ignore-lock --host 127.0.0.1 --port 4330",
    url: baseURL,
  },
});

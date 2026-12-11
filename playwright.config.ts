import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { loadTestEnv } from "./tests/support/env";

const env = loadTestEnv();
const isDemoProject = process.env.PW_DEMO === "1" || env.demoMode;
const isHeaded = process.env.PW_HEADED === "1";

const testsRoot = path.resolve(__dirname, "tests");
const resultsDir = path.join(testsRoot, "test-results");
const htmlReportDir = path.join(testsRoot, "artifacts", "reports", "html");
const jsonReportFile = path.join(
  testsRoot,
  "artifacts",
  "reports",
  "results.json",
);
const summaryReportFile = path.join(
  testsRoot,
  "artifacts",
  "reports",
  "summary.json",
);

export default defineConfig({
  testDir: testsRoot,
  outputDir: resultsDir,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: isDemoProject ? 300_000 : 120_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [
    ["list"],
    ["html", { outputFolder: htmlReportDir, open: "never" }],
    ["json", { outputFile: jsonReportFile }],
    [
      "./tests/support/summary-reporter.ts",
      { outputFile: summaryReportFile },
    ],
  ],
  use: {
    baseURL: env.baseUrl,
    headless: !isHeaded,
    viewport: { width: 1366, height: 768 },
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: {
      mode: "on",
      size: { width: 1366, height: 768 },
    },
    launchOptions: {
      slowMo: env.demoMode ? env.demoSlowMo : 0,
    },
  },
  webServer:
    env.testEnv === "local" && env.startLocalServer
      ? {
          command: "pnpm dev",
          url: env.baseUrl,
          reuseExistingServer: true,
          timeout: 120_000,
        }
      : undefined,
  projects: [
    {
      name: "modules",
      testDir: path.join(testsRoot, "modules"),
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1366, height: 768 },
      },
    },
    {
      name: "demo",
      testDir: path.join(testsRoot, "e2e"),
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1366, height: 768 },
        launchOptions: {
          slowMo: env.demoSlowMo,
        },
      },
    },
  ],
});

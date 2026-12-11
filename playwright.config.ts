import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { loadTestEnv } from "./tests/support/env";

const env = loadTestEnv();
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
  retries: 0,
  timeout: 300_000,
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
    video: "off",
    launchOptions: {
      slowMo: 0,
    },
  },
  webServer:
    env.testEnv === "local" && env.startLocalServer
      ? {
          command: "pnpm start",
          url: env.baseUrl,
          reuseExistingServer: false,
          timeout: 120_000,
        }
      : undefined,
  projects: [
    {
      name: "complete-demo",
      testDir: path.join(testsRoot, "e2e"),
      testMatch: /complete-demo\.spec\.ts/u,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1366, height: 768 },
        video: {
          mode: "on",
          size: { width: 1366, height: 768 },
        },
        launchOptions: {
          slowMo: 0,
        },
      },
    },
    {
      name: "modules",
      testDir: path.join(testsRoot, "modules"),
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1366, height: 768 },
        video: "off",
      },
    },
  ],
});

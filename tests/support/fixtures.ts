import path from "node:path";
import {
  
  type Browser,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { loadTestEnv } from "./env";
import { captureStepScreenshot } from "./screenshots";
import { finalizeAndSaveVideo } from "./video";

const env = loadTestEnv();

/** Runs a complete workflow inside one BrowserContext and saves its continuous video. */
export async function withRecordedModuleSession(
  browser: Browser,
  testInfo: TestInfo,
  videoFileName: string,
  moduleName: string,
  run: (ctx: { page: Page; context: BrowserContext }) => Promise<void>,
) {
  const context = await browser.newContext({
    baseURL: env.baseUrl,
    viewport: { width: 1366, height: 768 },
    recordVideo: {
      dir: path.join(process.cwd(), "tests", "test-results", "raw-videos"),
      size: { width: 1366, height: 768 },
    },
  });
  const page = await context.newPage();

  try {
    await run({ page, context });
  } catch (error) {
    await captureStepScreenshot(
      page,
      testInfo,
      moduleName,
      "failure-state",
    ).catch(() => undefined);
    throw error;
  } finally {
    await finalizeAndSaveVideo(page, context, testInfo, videoFileName).catch(
      () => undefined,
    );
  }
}


export { expect, test } from "@playwright/test";

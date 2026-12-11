import fs from "node:fs";
import path from "node:path";
import type { Page, TestInfo } from "@playwright/test";

function sanitizeSegment(value: string) {
  return value
    .toLowerCase()
    .replaceAll(/[^a-z0-9-_]+/g, "-")
    .replaceAll(/^-+|-+$/g, "");
}

/** Captures a named full-page screenshot under tests/artifacts/screenshots and attaches it to the Playwright report. */
export async function captureStepScreenshot(
  page: Page,
  testInfo: TestInfo,
  moduleName: string,
  stepName: string,
  options?: { fullPage?: boolean },
) {
  const safeModule = sanitizeSegment(moduleName) || "general";
  const safeStep = sanitizeSegment(stepName) || "step";
  const fileName = `${safeStep}.png`;
  const targetDir = path.join(
    process.cwd(),
    "tests",
    "artifacts",
    "screenshots",
    safeModule,
  );
  fs.mkdirSync(targetDir, { recursive: true });

  const filePath = path.join(targetDir, fileName);
  await page.screenshot({
    path: filePath,
    fullPage: options?.fullPage ?? true,
  });

  // Attachment name matches the on-disk relative path so report labels and files stay aligned.
  const attachName = path.posix.join(
    "tests/artifacts/screenshots",
    safeModule,
    fileName,
  );
  await testInfo.attach(attachName, {
    path: filePath,
    contentType: "image/png",
  });

  return filePath;
}

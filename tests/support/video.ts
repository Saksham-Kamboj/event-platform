import fs from "node:fs";
import path from "node:path";
import type { BrowserContext, Page, TestInfo } from "@playwright/test";

/** Closes the page/context cleanly and saves its recorded video to tests/artifacts/videos/<fileName>. */
export async function finalizeAndSaveVideo(
  page: Page,
  context: BrowserContext,
  testInfo: TestInfo,
  fileName: string,
) {
  const video = page.video();
  await context.close();
  if (!video) return null;

  const sourcePath = await video.path().catch(() => null);
  if (!sourcePath || !fs.existsSync(sourcePath)) return null;

  const targetDir = path.join(process.cwd(), "tests", "artifacts", "videos");
  fs.mkdirSync(targetDir, { recursive: true });
  const targetPath = path.join(
    targetDir,
    fileName.endsWith(".webm") ? fileName : `${fileName}.webm`,
  );

  fs.copyFileSync(sourcePath, targetPath);
  const savedName = fileName.endsWith(".webm") ? fileName : `${fileName}.webm`;
  // Attachment name matches the on-disk relative path so report labels and files stay aligned.
  await testInfo.attach(`tests/artifacts/videos/${savedName}`, {
    path: targetPath,
    contentType: "video/webm",
  });
  return targetPath;
}

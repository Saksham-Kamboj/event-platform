import fs from "node:fs";
import path from "node:path";
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from "@playwright/test/reporter";

type FailedTestDetail = {
  title: string;
  file: string;
  project: string;
  durationMs: number;
  error: string;
};

/** Writes a concise execution summary JSON report after every Playwright run. */
class SummaryReporter implements Reporter {
  private readonly outputFile: string;
  private startTime = 0;
  private passed = 0;
  private failed = 0;
  private skipped = 0;
  private timedOut = 0;
  private interrupted = 0;
  private readonly failures: FailedTestDetail[] = [];

  constructor(options?: { outputFile?: string }) {
    this.outputFile =
      options?.outputFile ??
      path.join(process.cwd(), "tests", "artifacts", "reports", "summary.json");
  }

  onBegin(_config: FullConfig, _suite: Suite) {
    this.startTime = Date.now();
  }

  onTestEnd(test: TestCase, result: TestResult) {
    switch (result.status) {
      case "passed": {
        this.passed += 1;
        break;
      }
      case "skipped": {
        this.skipped += 1;
        break;
      }
      case "timedOut": {
        this.timedOut += 1;
        this.failed += 1;
        this.failures.push({
          title: test.titlePath().join(" > "),
          file: path.relative(process.cwd(), test.location.file),
          project: test.parent.project()?.name ?? "default",
          durationMs: result.duration,
          error: result.error?.message ?? "Test timed out",
        });
        break;
      }
      case "interrupted": {
        this.interrupted += 1;
        break;
      }
      default: {
        this.failed += 1;
        this.failures.push({
          title: test.titlePath().join(" > "),
          file: path.relative(process.cwd(), test.location.file),
          project: test.parent.project()?.name ?? "default",
          durationMs: result.duration,
          error: result.error?.message ?? "Unknown failure",
        });
      }
    }
  }

  onEnd(result: FullResult) {
    const durationMs = Date.now() - this.startTime;
    const summary = {
      status: result.status,
      generatedAt: new Date().toISOString(),
      durationMs,
      counts: {
        total: this.passed + this.failed + this.skipped + this.interrupted,
        passed: this.passed,
        failed: this.failed,
        skipped: this.skipped,
        timedOut: this.timedOut,
        interrupted: this.interrupted,
      },
      artifacts: {
        htmlReport: "tests/artifacts/reports/html/index.html",
        jsonReport: "tests/artifacts/reports/results.json",
        videosDir: "tests/artifacts/videos",
        screenshotsDir: "tests/artifacts/screenshots",
        tracesDir: "tests/test-results",
      },
      failures: this.failures,
    };

    fs.mkdirSync(path.dirname(this.outputFile), { recursive: true });
    fs.writeFileSync(this.outputFile, JSON.stringify(summary, null, 2), "utf8");
  }
}

export default SummaryReporter;

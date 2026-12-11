import { spawnSync } from "node:child_process";
import path from "node:path";

const rawArgs = process.argv.slice(2);
const env = { ...process.env };
const playwrightArgs = ["exec", "playwright", "test"];

for (const arg of rawArgs) {
  if (arg === "--headed") {
    env.PW_HEADED = "1";
    continue;
  }
  if (arg === "--demo") {
    env.PW_DEMO = "1";
    env.DEMO_MODE = "true";
    continue;
  }
  if (arg === "--slow") {
    env.DEMO_MODE = "true";
    env.DEMO_SLOW_MO = env.DEMO_SLOW_MO || "300";
    env.DEMO_ACTION_DELAY = env.DEMO_ACTION_DELAY || "1500";
    env.DEMO_PAGE_DELAY = env.DEMO_PAGE_DELAY || "2500";
    continue;
  }
  playwrightArgs.push(arg);
}

const pnpmCmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const result = spawnSync(pnpmCmd, playwrightArgs, {
  cwd: path.resolve(process.cwd()),
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});

process.exit(result.status ?? 1);

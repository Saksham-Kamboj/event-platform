import { spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const rawArgs = process.argv.slice(2);
const env = { ...process.env };
const playwrightArgs = ["exec", "playwright", "test"];
let skipBuild = false;

for (const arg of rawArgs) {
  if (arg === "--headed") {
    env.PW_HEADED = "1";
    continue;
  }
  if (arg === "--demo") {
    env.PW_DEMO = "1";
    continue;
  }
  if (arg === "--no-build") {
    skipBuild = true;
    continue;
  }
  playwrightArgs.push(arg);
}

const isLocal = env.TEST_ENV !== "staging";
if (isLocal) {
  const requiredKeys = [
    "MONGODB_URI",
    "AUTH_SECRET",
    "DEMO_ORG_EMAIL",
    "DEMO_ORG_PASSWORD",
    "ADMIN_EMAIL",
    "ADMIN_PASSWORD",
  ];
  const missing = requiredKeys.filter((key) => !env[key]);
  if (missing.length > 0) {
    console.error(
      `Missing required .env.local variables for E2E run: ${missing.join(", ")}`,
    );
    process.exit(1);
  }
}

function isPortInUse(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host: "127.0.0.1" });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

const pnpmCmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const cwd = path.resolve(process.cwd());

if (isLocal && env.PW_NO_WEBSERVER !== "1") {
  const targetUrl = new URL(
    env.BASE_URL && !env.BASE_URL.includes("vercel.app")
      ? env.BASE_URL
      : "http://localhost:3000",
  );
  const port = Number(targetUrl.port || 3000);
  if (await isPortInUse(port)) {
    console.error(
      `Port ${port} is already in use. Stop any running dev/start server before running E2E against a fresh production build.`,
    );
    process.exit(1);
  }
}

if (isLocal && !skipBuild) {
  console.info("Step 1/2: Building production Next.js app (pnpm build)...");
  const buildResult = spawnSync(pnpmCmd, ["build"], {
    cwd,
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if ((buildResult.status ?? 1) !== 0) {
    console.error("Production build failed. Aborting E2E execution.");
    process.exit(buildResult.status ?? 1);
  }
}

console.info(
  "Step 2/2: Starting pnpm start via Playwright and running tests...",
);
const testResult = spawnSync(pnpmCmd, playwrightArgs, {
  cwd,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});

process.exit(testResult.status ?? 1);

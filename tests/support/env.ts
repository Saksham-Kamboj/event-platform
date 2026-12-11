import { loadEnvConfig } from "@next/env";

export type TestEnvConfig = {
  baseUrl: string;
  testEnv: "local" | "staging";
  demoSlowMo: number;
  demoActionDelay: number;
  demoPageDelay: number;
  demoSuccessDelay: number;
  startLocalServer: boolean;
  orgAccount: {
    email: string;
    password: string;
  };
  adminAccount: {
    email: string;
    password: string;
  };
  cleanupMongoUri: string;
};

function parsePositiveInt(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

/** Loads environment variables from .env.local / .env via @next/env. */
export function loadTestEnv(): TestEnvConfig {
  loadEnvConfig(process.cwd());

  const testEnv = process.env.TEST_ENV === "staging" ? "staging" : "local";
  const explicitLocalBaseUrl =
    process.env.BASE_URL && !process.env.BASE_URL.includes("vercel.app")
      ? process.env.BASE_URL
      : undefined;

  return {
    baseUrl:
      testEnv === "staging"
        ? process.env.BASE_URL || "http://localhost:3000"
        : explicitLocalBaseUrl || "http://localhost:3000",
    testEnv,
    demoSlowMo: parsePositiveInt(process.env.DEMO_SLOW_MO, 0),
    demoActionDelay: parsePositiveInt(process.env.DEMO_ACTION_DELAY, 400),
    demoPageDelay: parsePositiveInt(process.env.DEMO_PAGE_DELAY, 800),
    demoSuccessDelay: parsePositiveInt(process.env.DEMO_SUCCESS_DELAY, 1200),
    startLocalServer: process.env.PW_NO_WEBSERVER !== "1",
    orgAccount: {
      email: process.env.DEMO_ORG_EMAIL || "",
      password: process.env.DEMO_ORG_PASSWORD || "",
    },
    adminAccount: {
      email: process.env.ADMIN_EMAIL || "",
      password: process.env.ADMIN_PASSWORD || "",
    },
    cleanupMongoUri:
      testEnv === "local" ? process.env.MONGODB_URI || "" : "",
  };
}

/** Validates required .env.local credentials without printing secret values. */
export function validateTestCredentials(env: TestEnvConfig) {
  const missing: string[] = [];
  if (!env.orgAccount.email) missing.push("DEMO_ORG_EMAIL");
  if (!env.orgAccount.password) missing.push("DEMO_ORG_PASSWORD");
  if (!env.adminAccount.email) missing.push("ADMIN_EMAIL");
  if (!env.adminAccount.password) missing.push("ADMIN_PASSWORD");
  if (env.testEnv === "local" && !env.cleanupMongoUri) {
    missing.push("MONGODB_URI");
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required .env.local configuration for E2E demo: ${missing.join(", ")}`,
    );
  }
}

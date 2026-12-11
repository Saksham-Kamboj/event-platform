import { loadEnvConfig } from "@next/env";

export type TestEnvConfig = {
  baseUrl: string;
  testEnv: "local" | "staging";
  demoMode: boolean;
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
  const demoMode = process.env.DEMO_MODE === "true";

  return {
    baseUrl:
      process.env.BASE_URL || process.env.AUTH_URL || "http://localhost:3000",
    testEnv,
    demoMode,
    demoSlowMo: parsePositiveInt(process.env.DEMO_SLOW_MO, demoMode ? 200 : 0),
    demoActionDelay: parsePositiveInt(
      process.env.DEMO_ACTION_DELAY,
      demoMode ? 1500 : 250,
    ),
    demoPageDelay: parsePositiveInt(
      process.env.DEMO_PAGE_DELAY,
      demoMode ? 2500 : 400,
    ),
    demoSuccessDelay: parsePositiveInt(
      process.env.DEMO_SUCCESS_DELAY,
      demoMode ? 3000 : 500,
    ),
    startLocalServer: process.env.PW_NO_WEBSERVER !== "1",
    orgAccount: {
      email: process.env.DEMO_ORG_EMAIL || "organizer@gatherly.local",
      password: process.env.DEMO_ORG_PASSWORD || "",
    },
    adminAccount: {
      email: process.env.ADMIN_EMAIL || "admin@gatherly.local",
      password: process.env.ADMIN_PASSWORD || "",
    },
    cleanupMongoUri:
      testEnv === "local" ? process.env.MONGODB_URI || "" : "",
  };
}

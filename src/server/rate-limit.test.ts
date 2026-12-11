import assert from "node:assert/strict";
import { before, mock, test } from "node:test";

const buckets = new Map<
  string,
  { key: string; count: number; expiresAt: Date }
>();
const indexes: unknown[][] = [];

mock.module("@/lib/db", {
  exports: { connectDB: async () => undefined },
});
mock.module("@/lib/env", {
  exports: {
    getServerEnv: () => ({
      AUTH_SECRET: "test-secret",
      MONGODB_URI: "mongodb://test",
    }),
  },
});
mock.module("@/models/rate-limit-bucket", {
  exports: {
    RateLimitBucketModel: {
      createIndexes: async () => {
        indexes.push(["key"], ["expiresAt"]);
        return [];
      },
      findOneAndUpdate(
        filter: { key: string },
        update: { $inc: { count: number }; $setOnInsert: { expiresAt: Date } },
      ) {
        const current = buckets.get(filter.key) ?? {
          key: filter.key,
          count: 0,
          expiresAt: update.$setOnInsert.expiresAt,
        };
        current.count += update.$inc.count;
        buckets.set(filter.key, current);
        return { lean: async () => current };
      },
    },
  },
});

let rateLimit: typeof import("@/server/rate-limit");

before(async () => {
  rateLimit = await import("@/server/rate-limit");
});

test("rate limits count within a shared fixed window and reset in the next", async () => {
  const input = {
    scope: "login-test",
    identity: "203.0.113.7:user@example.com",
    limit: 2,
    windowSeconds: 60,
  };
  assert.equal((await rateLimit.checkRateLimit(input, 1_000)).allowed, true);
  assert.equal((await rateLimit.checkRateLimit(input, 2_000)).remaining, 0);
  assert.equal((await rateLimit.checkRateLimit(input, 3_000)).allowed, false);
  assert.equal((await rateLimit.checkRateLimit(input, 61_000)).allowed, true);
  assert.ok(indexes.length >= 2);
  assert.ok(
    [...buckets.keys()].every((key) => !key.includes("user@example.com")),
  );
});

test("client IP uses the nearest proxy address and validates it", () => {
  assert.equal(
    rateLimit.getClientIp(
      new Headers({ "x-forwarded-for": "198.51.100.8, 203.0.113.4" }),
    ),
    "203.0.113.4",
  );
  assert.equal(
    rateLimit.getClientIp(new Headers({ "x-forwarded-for": "not-an-ip" })),
    "unknown",
  );
});

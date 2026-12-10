import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { connectDB } from "@/lib/db";
import { RateLimitBucketModel } from "@/models/rate-limit-bucket";

const inputSchema = z.object({
  scope: z.string().regex(/^[a-z][a-z0-9-]{1,31}$/),
  identity: z.string().trim().min(1).max(400),
  limit: z.number().int().min(1).max(1000),
  windowSeconds: z.number().int().min(1).max(86_400),
});

let indexesReady: Promise<void> | undefined;

/** Ensures the indexes resource is available before use. */
function ensureIndexes() {
  indexesReady ??= Promise.all([
    RateLimitBucketModel.collection.createIndex({ key: 1 }, { unique: true }),
    RateLimitBucketModel.collection.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0 },
    ),
  ])
    .then(() => undefined)
    .catch((error: unknown) => {
      indexesReady = undefined;
      throw error;
    });
  return indexesReady;
}

/** Extracts the client IP address from the available request headers. */
export function getClientIp(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for");
  const candidate = forwarded
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .at(-1);
  return candidate && isIP(candidate) ? candidate : "unknown";
}

/** Checks the rate limit condition before continuing. */
export async function checkRateLimit(input: unknown, now = Date.now()) {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) throw new Error("Invalid rate limit configuration");

  await connectDB();
  await ensureIndexes();

  const { scope, identity, limit, windowSeconds } = parsed.data;
  const windowMs = windowSeconds * 1000;
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const expiresAt = new Date(windowStart + windowMs + 60_000);
  const pepper = getServerEnv().AUTH_SECRET ?? getServerEnv().MONGODB_URI;
  const digest = createHmac("sha256", pepper)
    .update(`${scope}\0${identity.toLowerCase()}\0${windowStart}`)
    .digest("hex");
  const key = `${scope}:${digest}`;

  /** Atomically increments the selected rate-limit bucket, optionally creating it. */
  const increment = (upsert: boolean) =>
    RateLimitBucketModel.findOneAndUpdate(
      { key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert, returnDocument: "after", setDefaultsOnInsert: true },
    ).lean();

  let bucket;
  try {
    bucket = await increment(true);
  } catch (error) {
    if (
      typeof error !== "object" ||
      error === null ||
      !("code" in error) ||
      error.code !== 11000
    )
      throw error;
    bucket = await increment(false);
  }

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((windowStart + windowMs - now) / 1000),
  );
  return {
    allowed: Boolean(bucket && bucket.count <= limit),
    remaining: Math.max(0, limit - (bucket?.count ?? limit)),
    retryAfterSeconds,
  };
}

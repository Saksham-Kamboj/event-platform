import mongoose from "mongoose";
import { getServerEnv } from "@/lib/env";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalCache = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

const cache = (globalCache.mongooseCache ??= { conn: null, promise: null });

/** Connects to MongoDB, reusing the existing connection when possible. */
export async function connectDB() {
  if (cache.conn?.connection.readyState === 1) {
    return cache.conn;
  }

  cache.conn = null;

  if (mongoose.connection.readyState === 1) {
    cache.conn = mongoose;
    return cache.conn;
  }

  if (!cache.promise) {
    const { MONGODB_URI: uri } = getServerEnv();
    cache.promise = mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  }

  const connectionPromise = cache.promise;
  try {
    cache.conn = await connectionPromise;
    return cache.conn;
  } catch (error) {
    if (cache.promise === connectionPromise) {
      cache.promise = null;
      cache.conn = null;
      console.error(
        "MongoDB connection failed:",
        error instanceof Error ? error.message : "Unknown connection error",
      );
    }
    throw new Error(
      "MongoDB connection failed. Check MONGODB_URI and your Atlas Network Access IP allowlist.",
    );
  }
}

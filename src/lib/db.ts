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

/**
 * Connects to MongoDB once per serverless isolate and reuses that connection.
 * Concurrent callers share the same in-flight promise so we never open
 * duplicate connections for a single warm instance.
 */
export async function connectDB() {
  if (cache.conn?.connection.readyState === 1) {
    return cache.conn;
  }

  if (mongoose.connection.readyState === 1) {
    cache.conn = mongoose;
    return cache.conn;
  }

  if (!cache.promise) {
    const { MONGODB_URI: uri } = getServerEnv();
    cache.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 5,
        minPoolSize: 1,
        maxIdleTimeMS: 60_000,
        serverSelectionTimeoutMS: 5_000,
        // Prefer IPv4 — avoids slow Happy Eyeballs stalls on some Vercel/Atlas paths.
        family: 4,
      })
      .then((connection) => {
        cache.conn = connection;
        return connection;
      })
      .catch((error) => {
        cache.promise = null;
        cache.conn = null;
        console.error(
          "MongoDB connection failed:",
          error instanceof Error ? error.message : "Unknown connection error",
        );
        throw new Error(
          "MongoDB connection failed. Check MONGODB_URI and your Atlas Network Access IP allowlist.",
        );
      });
  }

  return cache.promise;
}

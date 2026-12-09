import mongoose from "mongoose";
type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};
const globalCache = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};
const cache = globalCache.mongooseCache ?? { conn: null, promise: null };
globalCache.mongooseCache = cache;
export async function connectDB() {
  if (cache.conn) return cache.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Please define MONGODB_URI in .env.local");
  if (!cache.promise)
    cache.promise = mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });

  const connectionPromise = cache.promise;
  try {
    cache.conn = await connectionPromise;
    return cache.conn;
  } catch (error) {
    if (cache.promise === connectionPromise) {
      cache.promise = null;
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

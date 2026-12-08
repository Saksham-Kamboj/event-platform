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
  if (!cache.promise) cache.promise = mongoose.connect(uri);
  cache.conn = await cache.promise;
  return cache.conn;
}

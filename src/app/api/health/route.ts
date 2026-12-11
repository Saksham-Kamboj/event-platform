import { connection } from "next/server";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getPublishedEvents } from "@/server/queries/public-events";

/**
 * Keep-alive endpoint: warms the Mongo connection and public events cache so
 * the next visitor does not pay a cold-start + DB handshake.
 */
export async function GET() {
  await connection();
  const started = Date.now();
  await connectDB();
  await getPublishedEvents();
  return NextResponse.json({
    ok: true,
    ms: Date.now() - started,
  });
}

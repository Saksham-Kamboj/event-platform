import { cache } from "react";
import { connection } from "next/server";
import { auth } from "@/auth";
import {
  administratorScope,
  organizationScope,
} from "@/server/authorization-scope";

/**
 * Loads the current authenticated session through React request caching.
 * Awaits `connection()` first so NextAuth JWT crypto runs at request time
 * under Cache Components instead of during prerender.
 */
export const getSession = cache(async () => {
  await connection();
  return auth();
});

/** Returns the current session’s organization-scoped access. */
export const getOrganizationAccess = cache(async () => {
  const session = await getSession();
  return organizationScope(session?.user);
});

/** Returns the current session’s administrator-scoped access. */
export const getAdminAccess = cache(async () => {
  const session = await getSession();
  return administratorScope(session?.user);
});

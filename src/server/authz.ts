import { cache } from "react";
import { auth } from "@/auth";
import {
  administratorScope,
  organizationScope,
} from "@/server/authorization-scope";

/** Loads the current authenticated session through React request caching. */
export const getSession = cache(async () => auth());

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

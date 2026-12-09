import { cache } from "react";
import { auth } from "@/auth";
import {
  administratorScope,
  organizationScope,
} from "@/server/authorization-scope";

export const getSession = cache(async () => auth());

export const getOrganizationAccess = cache(async () => {
  const session = await getSession();
  return organizationScope(session?.user);
});

export const getAdminAccess = cache(async () => {
  const session = await getSession();
  return administratorScope(session?.user);
});

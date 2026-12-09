import { auth } from "@/auth";
import {
  administratorScope,
  organizationScope,
} from "@/server/authorization-scope";

export async function getOrganizationAccess() {
  const session = await auth();
  return organizationScope(session?.user);
}

export async function getAdminAccess() {
  const session = await auth();
  return administratorScope(session?.user);
}

import { auth } from "@/auth";

export async function getOrganizationAccess() {
  const session = await auth();
  if (session?.user?.role !== "ORG" || !session.user.orgId) return null;

  return {
    organizationId: session.user.orgId,
    name: session.user.name,
  };
}

export async function getAdminAccess() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN" || !session.user.orgId) return null;

  return { administratorId: session.user.orgId };
}

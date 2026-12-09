import { auth } from "@/auth";
import { getRoleHome, isAppRole } from "@/lib/rbac";
import { routes } from "@/lib/routes";
import { redirect } from "next/navigation";

export default async function OrganizationEventsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.orgId || !isAppRole(session.user.role))
    redirect(routes.auth.login);
  if (session.user.role !== "ORG") redirect(getRoleHome(session.user.role));

  return children;
}

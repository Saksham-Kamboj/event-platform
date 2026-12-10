import { getSession } from "@/server/authz";
import { getRoleHome, isAppRole } from "@/lib/rbac";
import { routes } from "@/lib/routes";
import { redirect } from "next/navigation";

/** Renders the admin layout component. */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session?.user?.orgId || !isAppRole(session.user.role))
    redirect(routes.auth.login);
  if (session.user.role !== "ADMIN") redirect(getRoleHome(session.user.role));

  return children;
}

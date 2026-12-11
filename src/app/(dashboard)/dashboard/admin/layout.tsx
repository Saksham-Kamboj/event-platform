import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AdminLoading from "@/app/(dashboard)/dashboard/admin/loading";
import { getSession } from "@/server/authz";
import { getRoleHome, isAppRole } from "@/lib/rbac";
import { routes } from "@/lib/routes";

async function AdminGate({ children }: Readonly<{ children: ReactNode }>) {
  await connection();
  const session = await getSession();
  if (!session?.user?.orgId || !isAppRole(session.user.role))
    redirect(routes.auth.login);
  if (session.user.role !== "ADMIN") redirect(getRoleHome(session.user.role));

  return children;
}

/** Renders the admin layout component. */
export default function AdminLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

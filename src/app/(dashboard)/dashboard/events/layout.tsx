import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import EventsLoading from "@/app/(dashboard)/dashboard/events/loading";
import { getSession } from "@/server/authz";
import { getRoleHome, isAppRole } from "@/lib/rbac";
import { routes } from "@/lib/routes";

async function OrganizationEventsGate({
  children,
}: Readonly<{ children: ReactNode }>) {
  await connection();
  const session = await getSession();
  if (!session?.user?.orgId || !isAppRole(session.user.role))
    redirect(routes.auth.login);
  if (session.user.role !== "ORG") redirect(getRoleHome(session.user.role));

  return children;
}

/** Renders the organization events layout component. */
export default function OrganizationEventsLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <Suspense fallback={<EventsLoading />}>
      <OrganizationEventsGate>{children}</OrganizationEventsGate>
    </Suspense>
  );
}

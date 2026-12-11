import { Suspense } from "react";
import { connection } from "next/server";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { DashboardChromeSkeleton } from "@/components/dashboard/dashboard-chrome-skeleton";
import { SiteHeader } from "@/components/dashboard/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { signOut } from "@/auth";
import { getSession } from "@/server/authz";
import { isAppRole } from "@/lib/rbac";
import { routes } from "@/lib/routes";
import { redirect } from "next/navigation";
import { getOrganizationEventOptions } from "@/server/queries/events";

/** Renders the authenticated dashboard shell inside a Suspense boundary. */
async function DashboardShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();
  const session = await getSession();
  if (!session?.user?.orgId || !isAppRole(session.user.role)) {
    redirect(routes.auth.login);
  }
  const events =
    session.user.role === "ORG" ? await getOrganizationEventOptions() : [];
  if (!events) redirect(routes.auth.login);
  /** Signs the current user out and returns them to the public home page. */
  const signOutAction = async () => {
    "use server";
    await signOut({ redirectTo: routes.home });
  };

  return (
    <SidebarProvider
      defaultOpen
      className="h-svh overflow-hidden"
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 16)",
        } as React.CSSProperties
      }
    >
      <AppSidebar
        variant="inset"
        user={{
          name: session.user.name ?? "Organizer",
          email: session.user.email ?? "",
          role: session.user.role,
          logoUrl: session.user.logoUrl ?? null,
        }}
        events={events}
        signOutAction={signOutAction}
      />
      <SidebarInset className="min-h-0 overflow-hidden">
        <SiteHeader
          title={
            session.user.role === "ADMIN"
              ? "Platform administration"
              : "Gatherly workspace"
          }
          role={session.user.role}
          events={events}
        />
        <div className="min-h-0 w-full min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-3">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

/** Renders the dashboard layout component. */
export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<DashboardChromeSkeleton />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}

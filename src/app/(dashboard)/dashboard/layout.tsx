import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { SiteHeader } from "@/components/dashboard/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");
  const signOutAction = async () => {
    "use server";
    await signOut({ redirectTo: "/" });
  };

  return (
    <SidebarProvider
      defaultOpen
      className="h-svh overflow-hidden"
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar
        variant="inset"
        user={{
          name: session.user.name ?? "Organizer",
          email: session.user.email ?? "",
          role: session.user.role,
        }}
        signOutAction={signOutAction}
      />
      <SidebarInset className="min-h-0 overflow-hidden">
        <SiteHeader
          title={
            session.user.role === "ADMIN"
              ? "Platform administration"
              : "Gatherly workspace"
          }
        />
        <div className="mx-auto min-h-0 w-full max-w-7xl flex-1 overflow-y-auto p-3">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

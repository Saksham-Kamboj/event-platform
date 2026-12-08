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
        }}
        signOutAction={signOutAction}
      />
      <SidebarInset>
        <SiteHeader title="Gatherly workspace" />
        <main className="mx-auto w-full max-w-7xl p-5 sm:p-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}

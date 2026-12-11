import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { DashboardBreadcrumbs } from "@/components/dashboard/dashboard-breadcrumbs";
import type { AppRole } from "@/lib/rbac";

type Props = {
  title: string;
  role: AppRole;
  events: { id: string; name: string }[];
};

/** Renders the site header component. */
export function SiteHeader({ title, role, events }: Readonly<Props>) {
  return (
    <header className="sticky top-0 z-10 flex h-(--header-height) shrink-0 items-center gap-2 border-b bg-card transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1.5 px-3">
        <SidebarTrigger className="-ml-1 shrink-0" />
        <Separator
          orientation="vertical"
          className="mx-1 h-7 shrink-0 bg-border data-[orientation=vertical]:h-7"
        />
        <div className="min-w-0">
          <h1 className="text-base font-medium leading-5">{title}</h1>
          <DashboardBreadcrumbs role={role} events={events} />
        </div>
      </div>
    </header>
  );
}

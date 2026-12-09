"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  LayoutDashboard,
  Ticket,
  Users,
  Settings,
  Plus,
  Command,
  Building2,
} from "lucide-react";
import { NavUser } from "@/components/dashboard/nav-user";
import { routes } from "@/lib/routes";
import type { AppRole } from "@/lib/rbac";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
  user: { name: string; email: string; role: AppRole };
  signOutAction: () => Promise<void>;
};

export function AppSidebar({ user, signOutAction, ...props }: AppSidebarProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  function closeMobileNavigation() {
    if (isMobile) setOpenMobile(false);
  }

  const [route, section, routeEventId, routeEventSection] = pathname
    .split("/")
    .filter(Boolean);
  const eventId =
    route === "dashboard" && section === "events" && routeEventId !== "new"
      ? routeEventId
      : undefined;
  const eventSection = eventId ? (routeEventSection ?? "overview") : undefined;
  const navItems =
    user.role === "ADMIN"
      ? [
          {
            title: "Overview",
            url: routes.dashboard.admin.home,
            icon: LayoutDashboard,
            isActive: pathname === routes.dashboard.admin.home,
          },
          {
            title: "Organizations",
            url: routes.dashboard.admin.organizations,
            icon: Building2,
            isActive: pathname === routes.dashboard.admin.organizations,
          },
          {
            title: "Events",
            url: routes.dashboard.admin.events,
            icon: CalendarDays,
            isActive: pathname === routes.dashboard.admin.events,
          },
        ]
      : [
          {
            title: "Dashboard",
            url: routes.dashboard.home,
            icon: LayoutDashboard,
            isActive: pathname === routes.dashboard.home,
          },
          {
            title: "Events",
            url: eventId
              ? routes.dashboard.events.section(eventId, "overview")
              : routes.dashboard.events.list,
            icon: CalendarDays,
            isActive:
              eventId !== undefined &&
              eventSection !== undefined &&
              ["overview", "builder", "form"].includes(eventSection),
          },
          ...(eventId
            ? [
                {
                  title: "Participants",
                  url: routes.dashboard.events.section(eventId, "participants"),
                  icon: Users,
                  isActive: eventSection === "participants",
                },
                {
                  title: "Tickets",
                  url: routes.dashboard.events.section(eventId, "tickets"),
                  icon: Ticket,
                  isActive: eventSection === "tickets",
                },
                {
                  title: "Settings",
                  url: routes.dashboard.events.section(eventId, "settings"),
                  icon: Settings,
                  isActive: eventSection === "settings",
                },
              ]
            : []),
        ];

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <Link
                href={routes.dashboard.home}
                onClick={closeMobileNavigation}
              >
                <Command className="size-5!" />
                <span className="text-base font-semibold">Gatherly</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {user.role !== "ADMIN" && (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === routes.dashboard.events.create}
              >
                <Link
                  href={routes.dashboard.events.create}
                  onClick={closeMobileNavigation}
                  aria-current={
                    pathname === routes.dashboard.events.create
                      ? "page"
                      : undefined
                  }
                >
                  <Plus />
                  <span>Create event</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
        <div className="mt-2">
          {navItems.map((item) => (
            <SidebarMenu key={item.title}>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={item.isActive}
                  tooltip={item.title}
                >
                  <Link
                    href={item.url}
                    onClick={closeMobileNavigation}
                    aria-current={item.isActive ? "page" : undefined}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          ))}
        </div>
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={{ ...user, avatar: "" }} signOutAction={signOutAction} />
      </SidebarFooter>
    </Sidebar>
  );
}

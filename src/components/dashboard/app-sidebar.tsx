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
  user: { name: string; email: string; role?: "ORG" | "ADMIN" };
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
  const eventHref = eventId ? `/dashboard/events/${eventId}` : undefined;
  const eventListHref = "/dashboard#events";
  const navItems =
    user.role === "ADMIN"
      ? [
          {
            title: "Overview",
            url: "/dashboard/admin",
            icon: LayoutDashboard,
            isActive: pathname === "/dashboard/admin",
          },
          {
            title: "Organizations",
            url: "/dashboard/admin/organizations",
            icon: Building2,
            isActive: pathname.startsWith("/dashboard/admin/organizations"),
          },
          {
            title: "Events",
            url: "/dashboard/admin/events",
            icon: CalendarDays,
            isActive: pathname.startsWith("/dashboard/admin/events"),
          },
        ]
      : [
          {
            title: "Dashboard",
            url: "/dashboard",
            icon: LayoutDashboard,
            isActive: pathname === "/dashboard",
          },
          {
            title: "Events",
            url: eventHref ? `${eventHref}/overview` : eventListHref,
            icon: CalendarDays,
            isActive:
              eventId !== undefined &&
              eventSection !== undefined &&
              ["overview", "builder", "form"].includes(eventSection),
          },
          ...(eventHref
            ? [
                {
                  title: "Participants",
                  url: `${eventHref}/participants`,
                  icon: Users,
                  isActive: eventSection === "participants",
                },
                {
                  title: "Tickets",
                  url: `${eventHref}/tickets`,
                  icon: Ticket,
                  isActive: eventSection === "tickets",
                },
                {
                  title: "Settings",
                  url: `${eventHref}/settings`,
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
              <Link href="/dashboard" onClick={closeMobileNavigation}>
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
                isActive={pathname === "/dashboard/events/new"}
              >
                <Link
                  href="/dashboard/events/new"
                  onClick={closeMobileNavigation}
                  aria-current={
                    pathname === "/dashboard/events/new" ? "page" : undefined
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

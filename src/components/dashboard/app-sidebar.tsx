"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Command } from "lucide-react";
import { NavUser } from "@/components/dashboard/nav-user";
import { routes } from "@/lib/routes";
import type { AppRole } from "@/lib/rbac";
import {
  createEventNavigationItem,
  getEventNavigationItems,
  getPrimaryNavigationItems,
} from "@/components/dashboard/app-sidebar-data";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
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
  const [activeHash, setActiveHash] = React.useState("");

  React.useEffect(() => {
    const updateHash = () => setActiveHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, []);

  function closeMobileNavigation() {
    if (isMobile) setOpenMobile(false);
  }

  const [route, section, routeEventId, routeEventSection] = pathname
    .split("/")
    .filter(Boolean);
  const eventId =
    user.role === "ORG" &&
    route === "dashboard" &&
    section === "events" &&
    routeEventId !== "new"
      ? routeEventId
      : undefined;
  const eventSection = eventId ? (routeEventSection ?? "overview") : undefined;
  const navItems = getPrimaryNavigationItems(user.role, pathname, activeHash);
  const eventNavItems =
    eventId && user.role === "ORG"
      ? getEventNavigationItems(eventId, eventSection)
      : [];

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
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === createEventNavigationItem.url}
                >
                  <Link
                    href={createEventNavigationItem.url}
                    onClick={closeMobileNavigation}
                    aria-current={
                      pathname === createEventNavigationItem.url
                        ? "page"
                        : undefined
                    }
                  >
                    <createEventNavigationItem.icon />
                    <span>{createEventNavigationItem.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        )}
        <SidebarGroup>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.title}>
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
            ))}
          </SidebarMenu>
        </SidebarGroup>
        {eventId && eventNavItems.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Event workspace</SidebarGroupLabel>
            <SidebarMenu>
              {eventNavItems.map((item) => (
                <SidebarMenuItem key={item.section}>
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
              ))}
            </SidebarMenu>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={{ ...user, avatar: "" }} signOutAction={signOutAction} />
      </SidebarFooter>
    </Sidebar>
  );
}

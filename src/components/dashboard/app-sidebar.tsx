"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerItem,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
} from "@/components/ui/dropdown-menu";

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
  user: {
    name: string;
    email: string;
    role: AppRole;
    logoUrl?: string | null;
  };
  events: { id: string; name: string }[];
  signOutAction: () => Promise<void>;
};

/** Renders the app sidebar component. */
export function AppSidebar({
  user,
  events,
  signOutAction,
  ...props
}: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();

  /** Handles mobile navigation. */
  function closeMobileNavigation() {
    if (isMobile) setOpenMobile(false);
  }

  const [route, section, routeEventId, routeEventSection] = pathname
    .split("/")
    .filter(Boolean);
  const routeEvent =
    user.role === "ORG" &&
    route === "dashboard" &&
    section === "events" &&
    routeEventId !== "new"
      ? events.find((event) => event.id === routeEventId)
      : undefined;
  const selectedEvent = routeEvent ?? events[0];
  const eventSection = routeEvent
    ? (routeEventSection ?? "overview")
    : undefined;
  const navItems = getPrimaryNavigationItems(user.role, pathname);
  const eventNavItems =
    selectedEvent && user.role === "ORG"
      ? getEventNavigationItems(selectedEvent.id, eventSection)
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
              <Link href={routes.home} onClick={closeMobileNavigation}>
                <Command className="size-5!" />
                <span className="text-base font-semibold">Gatherly</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarSeparator className="-mx-2 w-[calc(100%+1rem)]" />
      </SidebarHeader>
      <SidebarContent>
        {user.role !== "ADMIN" && (
          <SidebarGroup>
            <SidebarMenu className="gap-1">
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
          <SidebarMenu className="gap-1">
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
        {user.role === "ORG" && (
          <SidebarGroup>
            <SidebarGroupLabel>Event workspace</SidebarGroupLabel>
            {selectedEvent ? (
              <>
                <SidebarMenu className="gap-1">
                  <SidebarMenuItem>
                    <DropdownMenuPicker
                      value={selectedEvent.id}
                      onValueChange={(eventId) => {
                        router.push(
                          routes.dashboard.events.section(eventId, "overview"),
                        );
                        closeMobileNavigation();
                      }}
                    >
                      <DropdownMenuPickerTrigger
                        aria-label="Select event workspace"
                        className="w-full"
                      >
                        <DropdownMenuPickerValue />
                      </DropdownMenuPickerTrigger>
                      <DropdownMenuPickerContent>
                        {events.map((event) => (
                          <DropdownMenuPickerItem
                            key={event.id}
                            value={event.id}
                          >
                            {event.name}
                          </DropdownMenuPickerItem>
                        ))}
                      </DropdownMenuPickerContent>
                    </DropdownMenuPicker>
                  </SidebarMenuItem>
                </SidebarMenu>
                <SidebarMenu className="mt-1 gap-1">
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
              </>
            ) : (
              <p className="px-2 text-xs text-muted-foreground">
                Create an event to see its workspace tools.
              </p>
            )}
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} signOutAction={signOutAction} />
      </SidebarFooter>
    </Sidebar>
  );
}

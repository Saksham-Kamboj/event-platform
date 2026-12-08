"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarDays,
  LayoutDashboard,
  Ticket,
  Users,
  Settings,
  Plus,
  Command,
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
} from "@/components/ui/sidebar";

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
  user: { name: string; email: string };
  signOutAction: () => Promise<void>;
};

const navItems = [
  { title: "Overview", url: "/dashboard", icon: LayoutDashboard },
  { title: "Events", url: "/dashboard", icon: CalendarDays },
  { title: "Participants", url: "/dashboard", icon: Users },
  { title: "Tickets", url: "/dashboard", icon: Ticket },
  { title: "Settings", url: "/dashboard", icon: Settings },
];

export function AppSidebar({ user, signOutAction, ...props }: AppSidebarProps) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <Link href="/dashboard">
                <Command className="size-5!" />
                <span className="text-base font-semibold">Gatherly</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/dashboard/events/new">
                <Plus />
                <span>Create event</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className="mt-2">
          {navItems.map((item) => (
            <SidebarMenu key={item.title}>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip={item.title}>
                  <Link href={item.url}>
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

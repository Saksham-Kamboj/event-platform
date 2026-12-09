import {
  Building2,
  CalendarDays,
  FileText,
  Globe2,
  LayoutDashboard,
  Plus,
  Settings,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { AppRole } from "@/lib/rbac";
import { routes, type EventSection } from "@/lib/routes";

type SidebarNavigationItem = {
  title: string;
  url: string;
  icon: LucideIcon;
  isActive: boolean;
};

export const createEventNavigationItem = {
  title: "Create event",
  url: routes.dashboard.events.create,
  icon: Plus,
};

export function getPrimaryNavigationItems(
  role: AppRole,
  pathname: string,
  activeHash: string,
): SidebarNavigationItem[] {
  if (role === "ADMIN") {
    return [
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
    ];
  }

  return [
    {
      title: "Dashboard",
      url: routes.dashboard.home,
      icon: LayoutDashboard,
      isActive: pathname === routes.dashboard.home && activeHash !== "#events",
    },
    {
      title: "Events",
      url: routes.dashboard.events.list,
      icon: CalendarDays,
      isActive: pathname === routes.dashboard.home && activeHash === "#events",
    },
  ];
}

const eventWorkspaceItems: {
  title: string;
  section: EventSection;
  icon: LucideIcon;
}[] = [
  { title: "Event overview", section: "overview", icon: LayoutDashboard },
  { title: "Landing page", section: "builder", icon: Globe2 },
  { title: "Registration form", section: "form", icon: FileText },
  { title: "Participants", section: "participants", icon: Users },
  { title: "Tickets", section: "tickets", icon: Ticket },
  { title: "Settings", section: "settings", icon: Settings },
];

export function getEventNavigationItems(
  eventId: string,
  activeSection?: string,
): (SidebarNavigationItem & { section: EventSection })[] {
  return eventWorkspaceItems.map((item) => ({
    ...item,
    url: routes.dashboard.events.section(eventId, item.section),
    isActive: activeSection === item.section,
  }));
}

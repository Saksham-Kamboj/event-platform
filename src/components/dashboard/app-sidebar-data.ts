import {
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Globe2,
  Image,
  LayoutDashboard,
  Plus,
  Settings,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { AppRole } from "@/lib/rbac";
import { routes, type EventSection } from "@/lib/routes";
import { eventWorkspaceSequence } from "@/lib/event-workflow";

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

/** Returns the primary navigation items value or record to its caller. */
export function getPrimaryNavigationItems(
  role: AppRole,
  pathname: string,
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
      isActive: pathname === routes.dashboard.home,
    },
    {
      title: "Events",
      url: routes.dashboard.events.list,
      icon: CalendarDays,
      isActive: pathname === routes.dashboard.events.list,
    },
  ];
}

const eventWorkspaceIcons: Record<EventSection, LucideIcon> = {
  overview: LayoutDashboard,
  details: CalendarDays,
  media: Image,
  tickets: Ticket,
  form: FileText,
  builder: Globe2,
  review: ClipboardCheck,
  participants: Users,
  settings: Settings,
};

/** Returns the event navigation items value or record to its caller. */
export function getEventNavigationItems(
  eventId: string,
  activeSection?: string,
): (SidebarNavigationItem & { section: EventSection })[] {
  return eventWorkspaceSequence.map((item) => ({
    ...item,
    icon: eventWorkspaceIcons[item.section],
    url: routes.dashboard.events.section(eventId, item.section),
    isActive: activeSection === item.section,
  }));
}

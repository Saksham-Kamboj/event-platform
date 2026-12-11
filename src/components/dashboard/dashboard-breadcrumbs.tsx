"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { Home } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import type { AppRole } from "@/lib/rbac";
import { routes, type EventSection } from "@/lib/routes";

type Props = {
  role: AppRole;
  events: { id: string; name: string }[];
};

type BreadcrumbItemData = {
  label: string;
  href?: string;
};

const sectionLabels: Record<EventSection, string> = {
  overview: "Event overview",
  details: "Details",
  media: "Media",
  tickets: "Tickets",
  form: "Registration form",
  builder: "Landing page",
  review: "Final review",
  participants: "Participants",
  settings: "Settings",
};

/** Checks whether a route value is a supported event-management section. */
function isEventSection(value: string | undefined): value is EventSection {
  return value !== undefined && Object.hasOwn(sectionLabels, value);
}

/** Returns the breadcrumb items value or record to its caller. */
function getBreadcrumbItems(
  pathname: string,
  role: AppRole,
  events: Props["events"],
): BreadcrumbItemData[] {
  const segments = pathname.split("/").filter(Boolean);
  if (role === "ADMIN") {
    if (segments[2] === "profile") {
      return [
        { label: "Overview", href: routes.dashboard.admin.home },
        { label: "Profile" },
      ];
    }
    if (segments[2] === "organizations") {
      return [
        { label: "Overview", href: routes.dashboard.admin.home },
        { label: "Organizations" },
      ];
    }
    if (segments[2] === "events") {
      return [
        { label: "Overview", href: routes.dashboard.admin.home },
        { label: "Events" },
      ];
    }
    return [{ label: "Overview" }];
  }

  const dashboardItem = {
    label: "Dashboard",
    href: routes.dashboard.home,
  };
  if (segments[1] === "profile") {
    return [dashboardItem, { label: "Profile" }];
  }
  if (segments[1] !== "events") return [{ label: "Dashboard" }];
  if (segments.length === 2) {
    return [dashboardItem, { label: "Events" }];
  }
  if (segments[2] === "new") {
    return [
      dashboardItem,
      { label: "Events", href: routes.dashboard.events.list },
      { label: "Create event" },
    ];
  }

  const eventId = segments[2];
  const event = events.find((item) => item.id === eventId);
  const eventOverview = routes.dashboard.events.section(eventId, "overview");
  const items: BreadcrumbItemData[] = [
    dashboardItem,
    { label: "Events", href: routes.dashboard.events.list },
    { label: event?.name ?? "Event", href: eventOverview },
  ];

  const section = segments[3];
  if (!isEventSection(section)) return items;

  const hasParticipantDetails =
    section === "participants" && Boolean(segments[4]);
  const sectionItem = {
    label: sectionLabels[section],
    ...(hasParticipantDetails
      ? { href: routes.dashboard.events.section(eventId, section) }
      : {}),
  };
  items.push(sectionItem);
  if (hasParticipantDetails) {
    items.push({ label: "Participant details" });
  }
  return items;
}

/** Renders the dashboard breadcrumbs component. */
export function DashboardBreadcrumbs({ role, events }: Readonly<Props>) {
  const pathname = usePathname();
  const items = getBreadcrumbItems(pathname, role, events);

  return (
    <Breadcrumb>
      <BreadcrumbList className="flex-nowrap gap-1 text-xs">
        {items.map((item, index) => (
          <Fragment key={`${item.label}-${index}`}>
            {index > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem className="min-w-0">
              {item.href ? (
                <BreadcrumbLink asChild className="max-w-48 truncate">
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1"
                  >
                    {role !== "ADMIN" && index === 0 && (
                      <Home className="size-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {item.label}
                  </Link>
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage className="inline-flex max-w-52 items-center gap-1 truncate">
                  {role !== "ADMIN" && index === 0 && (
                    <Home className="size-3.5 shrink-0" aria-hidden="true" />
                  )}
                  {item.label}
                </BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

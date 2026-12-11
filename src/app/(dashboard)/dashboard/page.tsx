import Link from "next/link";
import { CalendarDays, Plus, Ticket, Users } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/server/authz";
import { isAppRole } from "@/lib/rbac";
import { routes } from "@/lib/routes";
import { DashboardEventList } from "@/components/dashboard/dashboard-event-list";
import { RecentRegistrationsCard } from "@/components/dashboard/recent-registrations-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { getOrganizationDashboardData } from "@/server/queries/dashboard";

/** Renders the dashboard page component. */
export default async function DashboardPage() {
  const session = await getSession();
  if (!session?.user?.orgId || !isAppRole(session.user.role))
    redirect(routes.auth.login);
  if (session.user.role === "ADMIN") redirect(routes.dashboard.admin.home);

  const dashboard = await getOrganizationDashboardData();
  if (!dashboard) redirect(routes.auth.login);

  const stats = [
    {
      label: "Total events",
      value: dashboard.totalEvents,
      icon: CalendarDays,
      tone: "bg-chart-1/10 text-chart-1",
    },
    {
      label: "Published events",
      value: dashboard.publishedEvents,
      icon: Ticket,
      tone: "bg-chart-2/10 text-chart-2",
    },
    {
      label: "Registrations",
      value: dashboard.totalRegistrations,
      icon: Users,
      tone: "bg-chart-3/10 text-chart-3",
    },
  ];

  return (
    <>
      <Card
        variant="featured"
        className="flex-col items-start justify-between gap-3 p-3 sm:flex-row sm:items-end"
      >
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary sm:text-sm">
            YOUR EVENT SPACE
          </p>
          <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
            Good to see you, {dashboard.greetingName}.
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Here’s what’s happening across your workspace.
          </p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link href={routes.dashboard.events.create}>
            <Plus aria-hidden="true" size={17} />
            Create event
          </Link>
        </Button>
      </Card>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <Card
            key={label}
            size="sm"
            variant="interactive"
            className="gap-0 py-3"
          >
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardDescription>{label}</CardDescription>
              <span className={`rounded-md p-2 ${tone}`}>
                <Icon aria-hidden="true" className="size-4" />
              </span>
            </CardHeader>
            <CardContent className="pt-2">
              <p className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {value.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-3">
          <DashboardEventList
            title="Upcoming events"
            description="Events that are still to come"
            emptyTitle="No upcoming events"
            emptyDescription="Create an event to get started."
            events={dashboard.upcomingEvents}
          />
          <DashboardEventList
            title="Past events"
            description="Your recently completed events"
            emptyTitle="No past events yet"
            emptyDescription="Completed events will appear here."
            events={dashboard.pastEvents}
          />
        </div>
        <RecentRegistrationsCard
          registrations={dashboard.recentRegistrations}
        />
      </div>
    </>
  );
}

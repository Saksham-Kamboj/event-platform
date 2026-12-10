import Link from "next/link";
import { CalendarDays, Plus, Ticket, Users } from "lucide-react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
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
  const session = await auth();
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
        className="flex-row flex-wrap items-end justify-between gap-4 p-4"
      >
        <div>
          <p className="text-sm font-semibold tracking-wide text-primary">
            YOUR EVENT SPACE
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Good to see you, {dashboard.greetingName}.
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Here’s what’s happening across your workspace.
          </p>
        </div>
        <Button asChild size="lg">
          <Link href={routes.dashboard.events.create}>
            <Plus aria-hidden="true" size={17} />
            Create event
          </Link>
        </Button>
      </Card>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} variant="interactive" className="gap-0 py-4">
            <CardHeader className="flex items-center justify-between gap-4">
              <CardDescription>{label}</CardDescription>
              <span className={`rounded-md p-2.5 ${tone}`}>
                <Icon aria-hidden="true" className="size-5" />
              </span>
            </CardHeader>
            <CardContent className="pt-4">
              <p className="text-3xl font-semibold tracking-tight">
                {value.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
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

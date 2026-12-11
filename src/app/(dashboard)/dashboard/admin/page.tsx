import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, CalendarDays, Ticket, Users } from "lucide-react";
import { RegistrationTrendChart } from "@/components/dashboard/registration-trend-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAdminPlatformSummary } from "@/server/queries/admin";
import { routes } from "@/lib/routes";

/** Renders the admin dashboard page component. */
export default async function AdminDashboardPage() {
  const summary = await getAdminPlatformSummary();
  if (!summary) redirect(routes.dashboard.home);

  const stats = [
    {
      label: "Organizations",
      value: summary.totalOrganizations,
      detail: `${summary.activeOrganizations.toLocaleString("en-IN")} active · ${summary.inactiveOrganizations.toLocaleString("en-IN")} inactive`,
      icon: Building2,
      tone: "bg-chart-1/10 text-chart-1",
    },
    {
      label: "Active organizations",
      value: summary.activeOrganizations,
      detail: `+${summary.newOrganizationsLast30Days.toLocaleString("en-IN")} joined in last 30 days`,
      icon: Users,
      tone: "bg-chart-2/10 text-chart-2",
    },
    {
      label: "Events",
      value: summary.totalEvents,
      detail: `${summary.publishedEvents.toLocaleString("en-IN")} published · +${summary.newEventsLast30Days.toLocaleString("en-IN")} in last 30 days`,
      icon: CalendarDays,
      tone: "bg-chart-3/10 text-chart-3",
    },
    {
      label: "Registrations",
      value: summary.totalRegistrations,
      detail: `${summary.registrationsLast30Days.toLocaleString("en-IN")} in last 30 days`,
      icon: Ticket,
      tone: "bg-chart-4/10 text-chart-4",
    },
  ];

  const eventStatuses = [
    {
      label: "Published",
      count: summary.eventStatusCounts.published,
      barClass: "bg-emerald-500",
      badgeVariant: "success" as const,
    },
    {
      label: "Draft",
      count: summary.eventStatusCounts.draft,
      barClass: "bg-muted-foreground/50",
      badgeVariant: "secondary" as const,
    },
    {
      label: "Closed",
      count: summary.eventStatusCounts.closed,
      barClass: "bg-amber-500",
      badgeVariant: "outline" as const,
    },
    {
      label: "Cancelled",
      count: summary.eventStatusCounts.cancelled,
      barClass: "bg-destructive",
      badgeVariant: "destructive" as const,
    },
  ];

  const activeOrgShare =
    summary.totalOrganizations > 0
      ? Math.round(
          (summary.activeOrganizations / summary.totalOrganizations) * 100,
        )
      : 0;

  return (
    <>
      <Card variant="featured" className="gap-4 p-4">
        <CardHeader className="p-0">
          <CardDescription className="font-semibold tracking-wide text-primary">
            PLATFORM ADMINISTRATION
          </CardDescription>
          <CardTitle className="text-3xl">Gatherly overview</CardTitle>
          <CardDescription>
            Monitor organization growth, event publishing activity, and
            platform-wide registration trends.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 p-0">
          <Button asChild>
            <Link href={routes.dashboard.admin.organizations}>
              <Building2 aria-hidden="true" />
              Manage organizations
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={routes.dashboard.admin.events}>
              <CalendarDays aria-hidden="true" />
              Review events
            </Link>
          </Button>
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, detail, icon: Icon, tone }) => (
          <Card key={label} variant="interactive" className="gap-0 py-4">
            <CardHeader className="flex items-center justify-between gap-4">
              <CardDescription>{label}</CardDescription>
              <span className={`rounded-md p-2.5 ${tone}`}>
                <Icon aria-hidden="true" className="size-5" />
              </span>
            </CardHeader>
            <CardContent className="space-y-1 pt-4">
              <p className="text-3xl font-semibold tracking-tight">
                {value.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <RegistrationTrendChart
          data={summary.registrationTrend}
          title="Platform registration trend"
          description="Daily registrations across all events over the last 30 days"
        />

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Event status breakdown</CardTitle>
              <CardDescription>
                Distribution across all{" "}
                {summary.totalEvents.toLocaleString("en-IN")} platform events
              </CardDescription>
            </CardHeader>
            <CardContent>
              {summary.totalEvents > 0 ? (
                <ul className="space-y-3">
                  {eventStatuses.map(
                    ({ label, count, barClass, badgeVariant }) => {
                      const percent = Math.round(
                        (count / summary.totalEvents) * 100,
                      );
                      return (
                        <li key={label} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <Badge variant={badgeVariant}>{label}</Badge>
                            <span className="font-medium tabular-nums">
                              {count.toLocaleString("en-IN")}{" "}
                              <span className="text-xs text-muted-foreground">
                                ({percent}%)
                              </span>
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full ${barClass}`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </li>
                      );
                    },
                  )}
                </ul>
              ) : (
                <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
                  No events created yet.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Organization activity</CardTitle>
              <CardDescription>
                Account status and 30-day onboarding
              </CardDescription>
            </CardHeader>
            <CardContent>
              {summary.totalOrganizations > 0 ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Active rate</span>
                      <span className="font-semibold tabular-nums">
                        {activeOrgShare}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${activeOrgShare}%` }}
                      />
                    </div>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 border-t pt-3 text-sm">
                    <div>
                      <dt className="text-xs text-muted-foreground">Active</dt>
                      <dd className="font-semibold tabular-nums">
                        {summary.activeOrganizations.toLocaleString("en-IN")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        Inactive
                      </dt>
                      <dd className="font-semibold tabular-nums">
                        {summary.inactiveOrganizations.toLocaleString("en-IN")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        New (30d)
                      </dt>
                      <dd className="font-semibold tabular-nums">
                        +
                        {summary.newOrganizationsLast30Days.toLocaleString(
                          "en-IN",
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
                  No organizations registered yet.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

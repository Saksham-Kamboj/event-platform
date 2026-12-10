import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, CalendarDays, Ticket, Users } from "lucide-react";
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
      icon: Building2,
      tone: "bg-chart-1/10 text-chart-1",
    },
    {
      label: "Active organizations",
      value: summary.activeOrganizations,
      icon: Users,
      tone: "bg-chart-2/10 text-chart-2",
    },
    {
      label: "Events",
      value: summary.totalEvents,
      icon: CalendarDays,
      tone: "bg-chart-3/10 text-chart-3",
    },
    {
      label: "Registrations",
      value: summary.totalRegistrations,
      icon: Ticket,
      tone: "bg-chart-4/10 text-chart-4",
    },
  ];

  return (
    <>
      <Card variant="featured" className="gap-4 p-4">
        <CardHeader className="p-0">
          <CardDescription className="font-semibold tracking-wide text-primary">
            PLATFORM ADMINISTRATION
          </CardDescription>
          <CardTitle className="text-3xl">Gatherly overview</CardTitle>
          <CardDescription>
            Monitor organizations, events, and registrations across the
            platform.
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
      <p className="mt-3 text-sm text-muted-foreground">
        {summary.publishedEvents.toLocaleString("en-IN")} events are currently
        published.
      </p>
    </>
  );
}

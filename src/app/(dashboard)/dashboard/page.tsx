import Link from "next/link";
import {
  CalendarDays,
  Users,
  Ticket,
  Plus,
  ArrowUpRight,
  Clock3,
} from "lucide-react";
import { auth } from "@/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { connectDB } from "@/lib/db";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
import { formatDate } from "@/lib/utils";
export default async function DashboardPage() {
  const session = await auth();
  await connectDB();
  const orgId = session?.user?.orgId;
  const events = await EventModel.find({ organizationId: orgId })
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();
  const eventIds = events.map((e) => e._id);
  const [totalEvents, activeEvents, totalRegistrations, recent] =
    await Promise.all([
      EventModel.countDocuments({ organizationId: orgId }),
      EventModel.countDocuments({ organizationId: orgId, status: "PUBLISHED" }),
      RegistrationModel.countDocuments({
        eventId: {
          $in: await EventModel.find({ organizationId: orgId }).distinct("_id"),
        },
      }),
      RegistrationModel.find({ eventId: { $in: eventIds } })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("eventId", "name")
        .lean(),
    ]);
  const stats = [
    {
      label: "Total events",
      value: totalEvents,
      icon: CalendarDays,
      tone: "bg-chart-1/10 text-chart-1",
    },
    {
      label: "Published events",
      value: activeEvents,
      icon: Ticket,
      tone: "bg-chart-2/10 text-chart-2",
    },
    {
      label: "Registrations",
      value: totalRegistrations,
      icon: Users,
      tone: "bg-chart-3/10 text-chart-3",
    },
  ];
  return (
    <>
      <Card
        variant="featured"
        className="flex-row flex-wrap items-end justify-between gap-4 p-6"
      >
        <div>
          <p className="text-sm font-semibold tracking-wide text-primary">
            YOUR EVENT SPACE
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Good to see you, {session?.user?.name?.split(" ")[0] ?? "there"}.
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Here’s what’s happening across your workspace.
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/dashboard/events/new">
            <Plus aria-hidden="true" size={17} />
            Create event
          </Link>
        </Button>
      </Card>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} variant="interactive" className="gap-0 py-5">
            <CardHeader className="flex items-center justify-between gap-4">
              <CardDescription>{label}</CardDescription>
              <span className={`rounded-lg p-2.5 ${tone}`}>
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
      <div className="mt-6 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card id="events">
          <CardHeader className="flex items-center justify-between gap-4">
            <div>
              <CardTitle>Your events</CardTitle>
              <CardDescription className="mt-1">
                Manage and track your events
              </CardDescription>
            </div>
            <Button asChild size="sm" variant="link">
              <Link href="/dashboard/events/new">
                Create new
                <ArrowUpRight aria-hidden="true" className="ml-1 size-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-2">
            {events.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                <span className="rounded-lg bg-primary/10 p-3 text-primary">
                  <CalendarDays aria-hidden="true" className="size-8" />
                </span>
                <h3 className="mt-4 font-semibold">No events yet</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your next great event starts here.
                </p>
                <Button asChild size="lg" className="mt-4">
                  <Link href="/dashboard/events/new">
                    <Plus aria-hidden="true" className="size-4" />
                    Create your first event
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="mt-3 divide-y divide-border/70">
                {events.map((event) => (
                  <Button
                    key={String(event._id)}
                    asChild
                    variant="ghost"
                    className="h-auto w-full justify-between px-3 py-4 text-left"
                  >
                    <Link
                      href={`/dashboard/events/${event._id}/overview`}
                      aria-label={`Open ${event.name}`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{event.name}</p>
                        <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <CalendarDays
                            aria-hidden="true"
                            className="size-3.5"
                          />
                          {formatDate(event.date)} · {event.category}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <Badge
                          variant={
                            event.status === "PUBLISHED"
                              ? "success"
                              : "secondary"
                          }
                        >
                          {event.status}
                        </Badge>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-4 text-muted-foreground"
                        />
                      </div>
                    </Link>
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent registrations</CardTitle>
            <CardDescription>Latest attendee activity</CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            {recent.length === 0 ? (
              <Card
                variant="muted"
                className="min-h-44 items-center justify-center gap-0 px-4 py-8 text-center text-muted-foreground"
              >
                <span className="mb-3 rounded-lg bg-accent p-3 text-accent-foreground">
                  <Users aria-hidden="true" className="size-5" />
                </span>
                Registrations will appear here.
              </Card>
            ) : (
              <div className="mt-3 divide-y divide-border/70">
                {recent.map((item) => (
                  <div
                    key={String(item._id)}
                    className="flex items-start gap-3 py-4"
                  >
                    <div className="rounded-lg bg-accent p-2.5 text-accent-foreground">
                      <Users aria-hidden="true" className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{item.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.email}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock3 aria-hidden="true" className="size-3" />
                        {formatDate(item.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

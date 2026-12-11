import Link from "next/link";
import { ArrowUpRight, CalendarDays, Plus } from "lucide-react";
import type { DashboardEventSummary } from "@/server/queries/dashboard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

type Props = {
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  events: DashboardEventSummary[];
};

/** Renders the dashboard event list component. */
export function DashboardEventList({
  title,
  description,
  emptyTitle,
  emptyDescription,
  events,
}: Readonly<Props>) {
  return (
    <Card size="sm">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          <CardDescription className="mt-0.5">{description}</CardDescription>
        </div>
        <Button asChild size="sm" variant="link" className="shrink-0 px-0">
          <Link href={routes.dashboard.events.create}>
            Create new
            <ArrowUpRight aria-hidden="true" className="ml-1 size-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="pt-0">
        {events.length === 0 ? (
          <Card
            size="sm"
            variant="muted"
            className="min-h-32 items-center justify-center gap-0 px-3 py-4 text-center text-muted-foreground"
          >
            <span className="rounded-md bg-primary/10 p-2.5 text-primary">
              <CalendarDays aria-hidden="true" className="size-6" />
            </span>
            <h3 className="mt-2.5 font-semibold text-foreground">
              {emptyTitle}
            </h3>
            <p className="mt-0.5 text-sm">{emptyDescription}</p>
            <Button asChild size="sm" className="mt-3">
              <Link href={routes.dashboard.events.create}>
                <Plus aria-hidden="true" className="size-4" />
                Create event
              </Link>
            </Button>
          </Card>
        ) : (
          <div className="divide-y divide-border/70">
            {events.map((event) => (
              <Button
                key={event.id}
                asChild
                variant="ghost"
                className="h-auto w-full justify-between gap-2 px-2 py-2.5 text-left"
              >
                <Link
                  href={routes.dashboard.events.section(event.id, "overview")}
                  aria-label={`Open ${event.name}`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{event.name}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays
                        aria-hidden="true"
                        className="size-3.5 shrink-0"
                      />
                      <span className="truncate">
                        {formatDate(event.date)} · {event.category}
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge
                      variant={
                        event.status === "PUBLISHED" ? "success" : "secondary"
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
  );
}

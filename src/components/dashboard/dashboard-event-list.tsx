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
    <Card>
      <CardHeader className="flex items-center justify-between gap-4">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription className="mt-1">{description}</CardDescription>
        </div>
        <Button asChild size="sm" variant="link">
          <Link href={routes.dashboard.events.create}>
            Create new
            <ArrowUpRight aria-hidden="true" className="ml-1 size-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="pt-2">
        {events.length === 0 ? (
          <Card
            variant="muted"
            className="min-h-44 items-center justify-center gap-0 px-4 py-6 text-center text-muted-foreground"
          >
            <span className="rounded-md bg-primary/10 p-3 text-primary">
              <CalendarDays aria-hidden="true" className="size-8" />
            </span>
            <h3 className="mt-4 font-semibold text-foreground">{emptyTitle}</h3>
            <p className="mt-1 text-sm">{emptyDescription}</p>
            <Button asChild size="sm" className="mt-4">
              <Link href={routes.dashboard.events.create}>
                <Plus aria-hidden="true" className="size-4" />
                Create event
              </Link>
            </Button>
          </Card>
        ) : (
          <div className="mt-3 divide-y divide-border/70">
            {events.map((event) => (
              <Button
                key={event.id}
                asChild
                variant="ghost"
                className="h-auto w-full justify-between px-3 py-4 text-left"
              >
                <Link
                  href={routes.dashboard.events.section(event.id, "overview")}
                  aria-label={`Open ${event.name}`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{event.name}</p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <CalendarDays aria-hidden="true" className="size-3.5" />
                      {formatDate(event.date)} · {event.category}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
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

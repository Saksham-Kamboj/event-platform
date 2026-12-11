"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { EventStepHeader } from "@/components/dashboard/event-step-header";
import { useEventSetupProgress } from "@/components/dashboard/event-setup-progress-provider";
import { Badge } from "@/components/ui/badge";
import { eventCreationSequence } from "@/lib/event-workflow";
import { routes } from "@/lib/routes";

/** Renders the persistent 7-step progress bar inside the event workspace layout. */
export function EventWorkspaceStepBar({
  eventId,
}: Readonly<{ eventId: string }>) {
  const pathname = usePathname();
  const progressContext = useEventSetupProgress();
  const currentStep = eventCreationSequence.find(
    (step) =>
      step.route &&
      pathname === routes.dashboard.events.section(eventId, step.route),
  );

  if (!currentStep) return null;

  return (
    <nav aria-label="Event creation steps" className="mb-4 overflow-x-auto">
      <ol className="flex min-w-max items-center gap-2">
        {eventCreationSequence.map((step, index) => {
          const complete = progressContext?.progress[step.id] === "completed";
          const active = step.id === currentStep.id;
          let badgeVariant: "default" | "success" | "outline" = "outline";
          if (active) badgeVariant = "default";
          else if (complete) badgeVariant = "success";
          const stepContent = (
            <>
              <Badge
                variant={badgeVariant}
                className="size-6 justify-center p-0"
              >
                {complete ? <Check aria-hidden="true" /> : index + 1}
              </Badge>
              <span
                className={
                  active
                    ? "text-sm font-semibold text-foreground"
                    : "text-sm text-muted-foreground"
                }
              >
                {step.label}
              </span>
            </>
          );
          const href = step.route
            ? routes.dashboard.events.section(eventId, step.route)
            : undefined;

          return (
            <li key={step.id} className="flex items-center gap-2">
              {href ? (
                <Link
                  href={href}
                  aria-current={active ? "step" : undefined}
                  className="flex items-center gap-2 rounded-md p-1 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {stepContent}
                </Link>
              ) : (
                <div
                  aria-current={active ? "step" : undefined}
                  className="flex items-center gap-2 p-1"
                >
                  {stepContent}
                </div>
              )}
              {index < eventCreationSequence.length - 1 && (
                <span
                  aria-hidden="true"
                  className="h-px w-4 bg-border sm:w-8"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Renders the real step header inside route loading fallbacks so title and subtitle stay visible. */
export function StepLoadingHeader({
  title,
  description,
  actions,
}: Readonly<{
  title: string;
  description: string;
  actions?: ReactNode;
}>) {
  const params = useParams<{ eventId?: string }>();
  const backHref = params.eventId
    ? routes.dashboard.events.section(params.eventId, "overview")
    : routes.dashboard.events.list;

  return (
    <EventStepHeader
      backHref={backHref}
      backLabel="Back to event overview"
      title={title}
      description={description}
      actions={actions}
    />
  );
}

import Link from "next/link";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { routes, type EventSection } from "@/lib/routes";
import {
  eventCreationSequence,
  type EventSetupStep,
} from "@/lib/event-workflow";

const steps = eventCreationSequence;

type Props = {
  currentStep: EventSetupStep;
  eventId?: string;
  children?: ReactNode;
};

/** Renders the event setup flow component. */
export function EventSetupFlow({
  currentStep,
  eventId,
  children,
}: Readonly<Props>) {
  const currentIndex = steps.findIndex((step) => step.id === currentStep);
  let previousStep: { label: string; route?: EventSection } | undefined;
  if (currentIndex > 0) previousStep = steps[currentIndex - 1];
  else if (currentIndex === 0) {
    previousStep = { label: "Event overview", route: "overview" };
  }
  const nextStep = steps[currentIndex + 1];

  return (
    <div className="space-y-4">
      <nav aria-label="Event creation steps" className="overflow-x-auto">
        <ol className="flex min-w-max items-center gap-2">
          {steps.map((step, index) => {
            const complete = index < currentIndex;
            const active = index === currentIndex;
            let badgeVariant: "outline" | "success" | "default" = "outline";
            if (complete) badgeVariant = "success";
            if (active) badgeVariant = "default";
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
            const href =
              eventId && step.route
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
                {index < steps.length - 1 && (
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
      {children}
      {eventId && (
        <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-5">
          {previousStep?.route ? (
            <Button asChild variant="outline">
              <Link
                href={routes.dashboard.events.section(
                  eventId,
                  previousStep.route,
                )}
              >
                Back: {previousStep.label}
              </Link>
            </Button>
          ) : (
            <span />
          )}
          {nextStep?.route && (
            <Button asChild>
              <Link
                href={routes.dashboard.events.section(eventId, nextStep.route)}
              >
                Continue to {nextStep.label}
              </Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

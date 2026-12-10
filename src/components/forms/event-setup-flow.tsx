"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { useEventSetupProgress } from "@/components/dashboard/event-setup-progress-provider";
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
  hideFooter?: boolean;
  children?: ReactNode;
};

/** Returns the previous and next step metadata for an event setup step. */
function getStepNavigation(currentStep: EventSetupStep) {
  const currentIndex = steps.findIndex((step) => step.id === currentStep);
  let previousStep: { label: string; route?: EventSection } | undefined;
  if (currentIndex > 0) previousStep = steps[currentIndex - 1];
  else if (currentIndex === 0) {
    previousStep = { label: "Event overview", route: "overview" };
  }
  const nextStep = steps[currentIndex + 1];
  return { currentIndex, previousStep, nextStep };
}

/** Renders the shared single-row footer with step navigation and optional form actions. */
export function EventSetupFooter({
  eventId,
  currentStep,
  actions,
}: Readonly<{
  eventId: string;
  currentStep: EventSetupStep;
  actions?: ReactNode;
}>) {
  const { previousStep, nextStep } = getStepNavigation(currentStep);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
      {previousStep?.route ? (
        <Button asChild variant="outline">
          <Link
            href={routes.dashboard.events.section(eventId, previousStep.route)}
          >
            Back: {previousStep.label}
          </Link>
        </Button>
      ) : (
        <span />
      )}
      <div className="flex flex-wrap items-center gap-3">
        {actions}
        {nextStep?.route && (
          <Button asChild variant={actions ? "outline" : "default"}>
            <Link
              href={routes.dashboard.events.section(eventId, nextStep.route)}
            >
              Continue to {nextStep.label}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

/** Renders the event setup flow component. */
export function EventSetupFlow({
  currentStep,
  eventId,
  hideFooter = false,
  children,
}: Readonly<Props>) {
  const { currentIndex } = getStepNavigation(currentStep);
  const progressContext = useEventSetupProgress();

  return (
    <div className="space-y-4">
      <nav aria-label="Event creation steps" className="overflow-x-auto">
        <ol className="flex min-w-max items-center gap-2">
          {steps.map((step, index) => {
            const complete = progressContext?.progress[step.id] === "completed";
            const active = index === currentIndex;
            const badgeVariant = active
              ? "default"
              : complete
                ? "success"
                : "outline";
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
      {eventId && !hideFooter && (
        <EventSetupFooter eventId={eventId} currentStep={currentStep} />
      )}
    </div>
  );
}

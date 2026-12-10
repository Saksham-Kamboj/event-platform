"use client";

import { useTransition, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useEventSetupProgress } from "@/components/dashboard/event-setup-progress-provider";
import { EventSetupFooter } from "@/components/forms/event-setup-flow";
import { markEventReviewComplete } from "@/server/actions/events";
import { routes, type EventSection } from "@/lib/routes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type ReadinessIssue = {
  step: EventSection;
  stepLabel: string;
  message: string;
};

/** Lets an organizer explicitly mark the current event setup as reviewed. */
export function EventReviewControls({
  eventId,
  isCurrent,
  reviewedAt,
  canMarkComplete,
  issue,
  children,
}: Readonly<{
  eventId: string;
  isCurrent: boolean;
  reviewedAt: string;
  canMarkComplete: boolean;
  issue?: ReadinessIssue;
  children?: ReactNode;
}>) {
  const setupProgress = useEventSetupProgress();
  const [isPending, startTransition] = useTransition();

  function markComplete() {
    startTransition(async () => {
      try {
        const result = await markEventReviewComplete(eventId);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        setupProgress?.completeStep("review");
        toast.success("Event setup review completed");
      } catch {
        toast.error("Could not save the review. Please try again.");
      }
    });
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            Setup review
            <Badge variant={isCurrent ? "success" : "secondary"}>
              {isCurrent ? "Complete" : "Pending"}
            </Badge>
          </CardTitle>
          <CardDescription>
            {isCurrent
              ? `Reviewed ${reviewedAt}. Saving any setup changes will require a new review.`
              : "Review the current event setup and mark it complete before publishing."}
          </CardDescription>
        </CardHeader>
        {!canMarkComplete && !isCurrent && issue && (
          <CardContent className="pt-0">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
              <p className="text-destructive">{issue.message}</p>
              <Button asChild size="sm" variant="outline">
                <Link
                  href={routes.dashboard.events.section(eventId, issue.step)}
                >
                  Edit {issue.stepLabel}
                </Link>
              </Button>
            </div>
          </CardContent>
        )}
      </Card>
      {children}
      <EventSetupFooter
        eventId={eventId}
        currentStep="review"
        actions={
          <Button
            type="button"
            onClick={markComplete}
            disabled={isPending || isCurrent || !canMarkComplete}
            loading={isPending}
          >
            {isCurrent ? "Review complete" : "Mark review complete"}
          </Button>
        }
      />
    </div>
  );
}

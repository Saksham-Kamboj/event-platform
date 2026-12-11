"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useEventSetupProgress } from "@/components/dashboard/event-setup-progress-provider";
import {
  cancelEvent,
  closeEventRegistrations,
  publishEvent,
  unpublishEvent,
} from "@/server/actions/events";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type EventStatus = "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
type PublishingAction = "publish" | "unpublish" | "close" | "cancel";

const actionMessages: Record<PublishingAction, string> = {
  publish: "Event is now live",
  unpublish: "Event moved back to draft",
  close: "Registrations closed",
  cancel: "Event cancelled",
};

/** Renders the event publishing controls component. */
export function EventPublishingControls({
  eventId,
  status,
  canPublish = true,
}: Readonly<{
  eventId: string;
  status: EventStatus;
  canPublish?: boolean;
}>) {
  const setupProgress = useEventSetupProgress();
  const [error, setError] = useState("");
  const [pendingAction, setPendingAction] = useState<PublishingAction | null>(
    null,
  );
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  /** Runs the action operation and returns its result. */
  async function runAction(action: PublishingAction) {
    setError("");
    setPendingAction(action);
    try {
      let result;
      switch (action) {
        case "publish":
          result = await publishEvent(eventId);
          break;
        case "unpublish":
          result = await unpublishEvent(eventId);
          break;
        case "close":
          result = await closeEventRegistrations(eventId);
          break;
        case "cancel":
          result = await cancelEvent(eventId);
          break;
      }
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      if (action === "publish") setupProgress?.completeStep("publish");
      if (action === "cancel") setConfirmCancelOpen(false);
      toast.success(
        action === "publish" && status === "CLOSED"
          ? "Registrations reopened"
          : actionMessages[action],
      );
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-end gap-2">
        {status === "DRAFT" && (
          <Button
            onClick={() => runAction("publish")}
            disabled={pendingAction !== null || !canPublish}
            loading={pendingAction === "publish"}
          >
            {pendingAction === "publish" ? "Publishing…" : "Publish event"}
          </Button>
        )}
        {status === "PUBLISHED" && (
          <>
            <Button
              onClick={() => runAction("close")}
              disabled={pendingAction !== null}
              loading={pendingAction === "close"}
            >
              {pendingAction === "close"
                ? "Closing registrations…"
                : "Close registrations"}
            </Button>
            <Button
              variant="outline"
              onClick={() => runAction("unpublish")}
              disabled={pendingAction !== null}
              loading={pendingAction === "unpublish"}
            >
              {pendingAction === "unpublish"
                ? "Unpublishing…"
                : "Unpublish event"}
            </Button>
          </>
        )}
        {status === "CLOSED" && (
          <>
            <Button
              onClick={() => runAction("publish")}
              disabled={pendingAction !== null || !canPublish}
              loading={pendingAction === "publish"}
            >
              {pendingAction === "publish"
                ? "Reopening…"
                : "Reopen registrations"}
            </Button>
            <Button
              variant="outline"
              onClick={() => runAction("unpublish")}
              disabled={pendingAction !== null}
              loading={pendingAction === "unpublish"}
            >
              {pendingAction === "unpublish"
                ? "Unpublishing…"
                : "Unpublish event"}
            </Button>
          </>
        )}
        {status !== "CANCELLED" && (
          <Button
            variant="destructive"
            onClick={() => setConfirmCancelOpen(true)}
            disabled={pendingAction !== null}
          >
            Cancel event
          </Button>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Dialog
        open={confirmCancelOpen}
        onOpenChange={(open) => {
          if (pendingAction === null) setConfirmCancelOpen(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this event?</DialogTitle>
            <DialogDescription>
              Its public page will display a cancelled notice, new registrations
              will stop, and registered attendees will receive a cancellation
              email when SMTP is configured. Existing registration records will
              be preserved.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pendingAction !== null}
              onClick={() => setConfirmCancelOpen(false)}
            >
              Keep event
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={pendingAction === "cancel"}
              disabled={pendingAction !== null}
              onClick={() => runAction("cancel")}
            >
              {pendingAction === "cancel" ? "Cancelling…" : "Cancel event"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

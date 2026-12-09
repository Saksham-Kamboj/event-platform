"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  cancelEvent,
  closeEventRegistrations,
  publishEvent,
  unpublishEvent,
} from "@/server/actions/events";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type EventStatus = "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
type PublishingAction = "publish" | "unpublish" | "close" | "cancel";

export function EventPublishingControls({
  eventId,
  status,
}: {
  eventId: string;
  status: EventStatus;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pendingAction, setPendingAction] = useState<PublishingAction | null>(
    null,
  );

  async function runAction(action: PublishingAction) {
    if (
      action === "cancel" &&
      !window.confirm(
        "Cancel this event? Its public page will be taken offline, and existing registrations will be kept.",
      )
    ) {
      return;
    }

    setError("");
    setPendingAction(action);
    try {
      const result =
        action === "publish"
          ? await publishEvent(eventId)
          : action === "unpublish"
            ? await unpublishEvent(eventId)
            : action === "close"
              ? await closeEventRegistrations(eventId)
              : await cancelEvent(eventId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {status === "DRAFT" && (
          <Button
            onClick={() => runAction("publish")}
            disabled={pendingAction !== null}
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
              disabled={pendingAction !== null}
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
            onClick={() => runAction("cancel")}
            disabled={pendingAction !== null}
            loading={pendingAction === "cancel"}
          >
            {pendingAction === "cancel" ? "Cancelling…" : "Cancel event"}
          </Button>
        )}
      </div>
      {error && (
        <Alert variant="destructive" className="mt-3">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

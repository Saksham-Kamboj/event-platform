"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteDraftEvent } from "@/server/actions/events";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";

export function DeleteDraftEventButton({
  eventId,
  eventName,
}: {
  eventId: string;
  eventName: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function removeDraft() {
    if (
      !window.confirm(
        `Permanently delete the draft event "${eventName}"? This is only allowed when it has no registrations.`,
      )
    ) {
      return;
    }

    setError("");
    startTransition(async () => {
      try {
        const result = await deleteDraftEvent(eventId);
        if (!result.ok) {
          setError(result.error);
          toast.error(result.error);
          return;
        }

        toast.success("Draft event deleted");
        router.replace(routes.dashboard.events.list);
      } catch {
        const message = "Could not delete the draft event. Please try again.";
        setError(message);
        toast.error(message);
      }
    });
  }

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="destructive"
        loading={pending}
        disabled={pending}
        onClick={removeDraft}
      >
        {pending ? "Deleting draft…" : "Delete draft event"}
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

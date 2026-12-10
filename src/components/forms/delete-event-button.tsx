"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { deleteCancelledEvent } from "@/server/actions/admin";
import { deleteOrganizationEvent } from "@/server/actions/events";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { routes } from "@/lib/routes";

/** Renders the delete event button component. */
export function DeleteEventButton({
  eventId,
  eventName,
  scope = "organization",
  redirectToList = false,
}: Readonly<{
  eventId: string;
  eventName: string;
  scope?: "organization" | "admin";
  redirectToList?: boolean;
}>) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  /** Removes the event item from the current collection. */
  function removeEvent() {
    const audience = scope === "admin" ? "cancelled event" : "event";
    if (
      !window.confirm(
        `Permanently delete the ${audience} "${eventName}"? This is only allowed when it has no registrations.`,
      )
    ) {
      return;
    }

    setError("");
    startTransition(async () => {
      try {
        const result =
          scope === "admin"
            ? await deleteCancelledEvent({ eventId })
            : await deleteOrganizationEvent(eventId);
        if (!result.ok) {
          setError(result.error);
          toast.error(result.error);
          return;
        }

        toast.success("Event deleted");
        if (redirectToList) router.replace(routes.dashboard.events.list);
      } catch {
        const message = "Could not delete the event. Please try again.";
        setError(message);
        toast.error(message);
      }
    });
  }

  return (
    <div className="space-y-3">
      <Button
        type="button"
        size="sm"
        variant="destructive"
        loading={pending}
        disabled={pending}
        onClick={removeEvent}
      >
        {pending ? "Deleting…" : "Delete event"}
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

/** Renders the delete event menu item component. */
export function DeleteEventMenuItem({
  eventId,
  eventName,
  scope = "organization",
}: Readonly<{
  eventId: string;
  eventName: string;
  scope?: "organization" | "admin";
}>) {
  const [pending, startTransition] = useTransition();

  /** Removes the event item from the current collection. */
  function removeEvent() {
    const audience = scope === "admin" ? "cancelled event" : "event";
    if (
      !window.confirm(
        `Permanently delete the ${audience} "${eventName}"? This is only allowed when it has no registrations.`,
      )
    ) {
      return;
    }

    startTransition(async () => {
      try {
        const result =
          scope === "admin"
            ? await deleteCancelledEvent({ eventId })
            : await deleteOrganizationEvent(eventId);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }

        toast.success("Event deleted");
      } catch {
        toast.error("Could not delete the event. Please try again.");
      }
    });
  }

  return (
    <DropdownMenuItem
      variant="destructive"
      disabled={pending}
      onSelect={removeEvent}
    >
      <Trash2 aria-hidden="true" />
      {pending ? "Deleting…" : "Delete event"}
    </DropdownMenuItem>
  );
}

"use client";

import { useTransition } from "react";
import { Ban } from "lucide-react";
import { toast } from "sonner";
import { takeDownEvent } from "@/server/actions/admin";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

export function EventTakedownMenuItem({
  eventId,
  eventName,
}: {
  eventId: string;
  eventName: string;
}) {
  const [pending, startTransition] = useTransition();

  function takeDown() {
    if (
      !window.confirm(
        `Take down "${eventName}"? Its public page will show a cancelled notice, registered attendees will be notified if email is configured, and existing registrations will be preserved.`,
      )
    ) {
      return;
    }

    startTransition(async () => {
      try {
        const result = await takeDownEvent({ eventId });
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Event taken down");
      } catch {
        toast.error("Could not take down this event. Please try again.");
      }
    });
  }

  return (
    <DropdownMenuItem
      variant="destructive"
      disabled={pending}
      onSelect={takeDown}
    >
      <Ban aria-hidden="true" />
      {pending ? "Taking down…" : "Take down"}
    </DropdownMenuItem>
  );
}

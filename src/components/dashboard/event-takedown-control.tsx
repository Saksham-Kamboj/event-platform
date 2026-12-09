"use client";

import { useState, useTransition } from "react";
import { takeDownEvent } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";

export function EventTakedownControl({
  eventId,
  eventName,
}: {
  eventId: string;
  eventName: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function takeDown() {
    if (
      !window.confirm(
        `Take down "${eventName}"? Its public page will be removed, and existing registrations will be preserved.`,
      )
    )
      return;

    setError("");
    startTransition(async () => {
      try {
        const result = await takeDownEvent({ eventId });
        if (!result.ok) {
          setError(result.error);
          return;
        }
      } catch {
        setError("Could not take down this event. Please try again.");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Button
        type="button"
        size="sm"
        variant="destructive"
        loading={pending}
        onClick={takeDown}
      >
        {pending ? "Taking down…" : "Take down"}
      </Button>
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}

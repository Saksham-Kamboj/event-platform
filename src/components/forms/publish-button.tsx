"use client";
import { useState } from "react";
import { publishEvent } from "@/server/actions/events";
export function PublishButton({ eventId }: { eventId: string }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function publish() {
    setPending(true);
    const result = await publishEvent(eventId);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    window.location.reload();
  }
  return (
    <div>
      <button onClick={publish} disabled={pending} className="btn btn-primary">
        {pending ? "Publishing…" : "Publish event"}
      </button>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

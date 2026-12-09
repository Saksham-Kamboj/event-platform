"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { publishEvent } from "@/server/actions/events";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
export function PublishButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function publish() {
    setPending(true);
    try {
      const result = await publishEvent(eventId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <Button onClick={publish} loading={pending}>
        {pending ? "Publishing…" : "Publish event"}
      </Button>
      {error && (
        <Alert variant="destructive" className="mt-2">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

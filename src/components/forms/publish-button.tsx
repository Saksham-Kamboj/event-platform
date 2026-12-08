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
    const result = await publishEvent(eventId);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }
  return (
    <div>
      <Button onClick={publish} disabled={pending}>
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

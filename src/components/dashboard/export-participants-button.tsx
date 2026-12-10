"use client";

import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";

/** Renders the export participants button component. */
export function ExportParticipantsButton({
  eventId,
}: Readonly<{ eventId: string }>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  /** Starts a participant CSV download for the current event. */
  async function exportCsv() {
    setPending(true);
    setError("");

    try {
      const response = await fetch(routes.api.participantExport(eventId));
      if (!response.ok) {
        throw new Error("Export request failed.");
      }

      const filename =
        response.headers
          .get("content-disposition")
          ?.match(/filename="([^"]+)"/i)?.[1] ?? "participants.csv";
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("Could not export participants. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <Button type="button" onClick={exportCsv} loading={pending}>
        Export CSV
      </Button>
      {error && (
        <Alert variant="destructive" className="mt-2">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

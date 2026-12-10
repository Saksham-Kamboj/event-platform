"use client";

import { useTransition } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Renders the dashboard error state and its recovery action. */
export default function DashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <main className="flex min-h-full items-center justify-center p-4">
      <Card className="w-full max-w-lg p-4">
        <CardContent className="space-y-4 p-0">
          <Alert variant="destructive">
            <AlertTitle>Dashboard could not load</AlertTitle>
            <AlertDescription>
              Check your MongoDB connection. For Atlas, add your current IP
              address under Network Access, then try again.
            </AlertDescription>
          </Alert>
          <Button
            loading={pending}
            onClick={() => startTransition(() => reset())}
          >
            Try again
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

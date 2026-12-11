"use client";

import { useTransition } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Renders the admin dashboard error state and recovery action. */
export default function AdminDashboardError({
  reset,
}: Readonly<{
  reset: () => void;
}>) {
  const [pending, startTransition] = useTransition();

  return (
    <main className="flex min-h-full items-center justify-center p-4">
      <Card className="w-full max-w-lg p-4">
        <CardContent className="space-y-4 p-0">
          <Alert variant="destructive">
            <AlertTitle>Admin dashboard could not load</AlertTitle>
            <AlertDescription>
              Unable to load platform administration metrics right now. Check
              your database connection and try again.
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

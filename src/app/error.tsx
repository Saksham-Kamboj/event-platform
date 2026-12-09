"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Please try again. If the issue continues, check your database
          connection.
        </p>
        <Button
          className="mt-5"
          loading={pending}
          onClick={() => startTransition(() => reset())}
        >
          Try again
        </Button>
      </div>
    </main>
  );
}

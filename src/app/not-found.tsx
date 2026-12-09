import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFound() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4 py-8">
      <Card className="w-full max-w-md p-8 text-center sm:p-10">
        <CardContent className="p-0">
          <p className="text-sm font-semibold text-primary">404 · NOT FOUND</p>
          <h1 className="mt-3 text-3xl font-bold">
            We couldn’t find that page
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The page may have moved or the event may no longer be published.
          </p>
          <Button asChild className="mt-6">
            <Link href="/">Go home</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

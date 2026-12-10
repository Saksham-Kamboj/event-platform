import type { ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Sparkles, UsersRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

type Props = {
  children: ReactNode;
  footer: string;
};

/** Renders the auth layout component. */
export function AuthLayout({ children, footer }: Readonly<Props>) {
  return (
    <main className="flex h-svh items-center justify-center overflow-hidden bg-muted p-2 sm:p-3">
      <div className="flex h-full max-h-[75vh] w-full max-w-5xl flex-col">
        <div className="mb-2 shrink-0 text-center md:hidden">
          <Link
            href="/"
            className="text-xl font-bold tracking-tight cursor-pointer"
          >
            Gatherly<span className="text-primary">.</span>
          </Link>
        </div>
        <Card className="min-h-0 flex-1 overflow-hidden p-0 shadow-xl">
          <CardContent className="grid h-full min-h-0 p-0 md:grid-cols-2 md:grid-rows-1">
            <div className="relative hidden min-h-0 overflow-hidden bg-linear-to-br from-indigo-950 via-violet-900 to-indigo-700 md:col-start-1 md:row-start-1 md:block">
              <div className="absolute -top-16 -right-16 size-64 rounded-md bg-violet-400/20 blur-3xl" />
              <div className="absolute -bottom-20 -left-16 size-72 rounded-md bg-indigo-300/20 blur-3xl" />
              <div className="relative flex h-full min-h-0 flex-col justify-between p-4 text-white lg:p-5">
                <Link
                  href="/"
                  className="flex items-center gap-2 text-xl font-semibold tracking-[0.2em]"
                >
                  <Sparkles aria-hidden="true" className="size-4" />
                  GATHERLY
                </Link>
                <div className="my-3">
                  <p className="text-sm font-medium text-indigo-200">
                    YOUR EVENTS, IN GOOD COMPANY
                  </p>
                  <h2 className="mt-2 text-2xl leading-tight font-semibold lg:text-3xl">
                    Make every gathering count.
                  </h2>
                  <p className="mt-3 max-w-sm text-sm leading-6 text-indigo-100">
                    Create experiences people look forward to attending.
                  </p>
                </div>
                <div className="rounded-md border border-white/15 bg-white/10 p-3 shadow-xl backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <Badge className="border-white/20 bg-white/10 text-white hover:bg-white/10">
                      COMMUNITY EVENT
                    </Badge>
                    <CalendarDays
                      aria-hidden="true"
                      className="size-5 text-indigo-200"
                    />
                  </div>
                  <h3 className="mt-3 text-base font-semibold lg:text-lg">
                    Bring your next idea together.
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-indigo-100">
                    <span className="inline-flex items-center gap-2">
                      <MapPin aria-hidden="true" className="size-4" />
                      Any place
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <UsersRound aria-hidden="true" className="size-4" />
                      Your community
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="min-h-0 overflow-y-auto p-3 md:col-start-2 md:row-start-1">
              <div className="flex min-h-full flex-col justify-center">
                {children}
              </div>
            </div>
          </CardContent>
        </Card>
        <p className="mt-2 shrink-0 text-center text-xs text-muted-foreground">
          {footer}
        </p>
      </div>
    </main>
  );
}

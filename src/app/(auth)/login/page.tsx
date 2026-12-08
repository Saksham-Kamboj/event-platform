import Link from "next/link";
import { CalendarDays, MapPin, Sparkles, UsersRound } from "lucide-react";
import { LoginForm } from "@/components/forms/login-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>;
}) {
  const { created } = await searchParams;

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted p-4 sm:p-8">
      <div className="w-full max-w-5xl">
        <div className="mb-5 text-center md:hidden">
          <Link href="/" className="text-xl font-bold tracking-tight">
            Gatherly<span className="text-primary">.</span>
          </Link>
        </div>
        <Card className="overflow-hidden p-0 shadow-xl">
          <CardContent className="grid p-0 md:grid-cols-2">
            <div className="flex items-center p-6 sm:p-8 lg:p-10">
              <LoginForm created={created === "1"} />
            </div>
            <div className="relative hidden min-h-[34rem] overflow-hidden bg-linear-to-br from-indigo-950 via-violet-900 to-indigo-700 md:block">
              <div className="absolute -right-16 -top-16 size-64 rounded-full bg-violet-400/20 blur-3xl" />
              <div className="absolute -bottom-20 -left-16 size-72 rounded-full bg-indigo-300/20 blur-3xl" />
              <div className="relative flex h-full flex-col justify-between p-8 text-white lg:p-10">
                <div className="flex items-center gap-2 text-sm font-semibold tracking-[0.2em]">
                  <Sparkles aria-hidden="true" className="size-4" />
                  GATHERLY
                </div>
                <div className="my-12">
                  <p className="text-sm font-medium text-indigo-200">
                    YOUR EVENTS, IN GOOD COMPANY
                  </p>
                  <h2 className="mt-4 text-3xl font-semibold leading-tight">
                    Make every gathering count.
                  </h2>
                  <p className="mt-3 max-w-sm text-sm leading-6 text-indigo-100">
                    Create experiences people look forward to attending.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-5 shadow-xl backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <Badge className="border-white/20 bg-white/10 text-white hover:bg-white/10">
                      COMMUNITY EVENT
                    </Badge>
                    <CalendarDays
                      aria-hidden="true"
                      className="size-5 text-indigo-200"
                    />
                  </div>
                  <h3 className="mt-5 text-xl font-semibold">
                    Bring your next idea together.
                  </h3>
                  <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-sm text-indigo-100">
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
          </CardContent>
        </Card>
        <p className="mt-5 text-center text-xs text-muted-foreground">
          Secure sign-in for your Gatherly organization workspace.
        </p>
      </div>
    </main>
  );
}

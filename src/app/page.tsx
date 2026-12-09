import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Globe2,
  Ticket,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { auth } from "@/auth";
import { getRoleHome, isAppRole } from "@/lib/rbac";
import { routes } from "@/lib/routes";

export default async function Home() {
  const session = await auth();
  const user =
    session?.user?.orgId && isAppRole(session.user.role)
      ? {
          name: session.user.name?.trim() || "Gatherly user",
          email: session.user.email ?? "",
          logoUrl: session.user.logoUrl ?? null,
          dashboardHref: getRoleHome(session.user.role),
        }
      : null;
  const initials =
    user?.name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() ?? "G";

  return (
    <main className="min-h-svh bg-background">
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link href={routes.home} className="text-2xl font-bold">
          Gatherly<span className="text-primary">.</span>
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-2">
          {user ? (
            <>
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <Avatar className="size-9 border border-border">
                  <AvatarImage
                    src={user.logoUrl ?? undefined}
                    alt={`${user.name} logo`}
                  />
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <div className="grid min-w-0 max-w-44 text-left leading-tight">
                  <span className="truncate text-sm font-medium">
                    {user.name}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </span>
                </div>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href={user.dashboardHref}>
                  Dashboard <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </>
          ) : (
            <>
              <Button asChild size="sm" variant="outline">
                <Link href={routes.auth.login}>Log in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href={routes.auth.register}>
                  Get started <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-12 lg:py-24">
        <div>
          <Badge variant="secondary" className="gap-2 px-3 py-1.5">
            <span aria-hidden="true" className="size-2 rounded-md bg-primary" />
            THE EVENT PLATFORM FOR TEAMS
          </Badge>
          <h1 className="mt-6 text-4xl leading-tight font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Bring your next big event{" "}
            <span className="text-primary">to life.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
            Create beautiful event pages, collect registrations and manage every
            attendee — all from one simple workspace.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href={routes.auth.register}>
                Create your first event <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href={routes.auth.login}>Explore dashboard</Link>
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <CheckCircle2
                aria-hidden="true"
                className="size-4 text-accent-foreground"
              />
              Free registrations
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2
                aria-hidden="true"
                className="size-4 text-accent-foreground"
              />
              No code required
            </span>
          </div>
        </div>

        <Card
          variant="interactive"
          className="relative gap-0 overflow-hidden p-4 shadow-xl sm:p-5"
        >
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border p-0 pb-4">
            <div>
              <p className="text-xs text-muted-foreground">EVENT OVERVIEW</p>
              <p className="mt-1 font-semibold">Your workspace</p>
            </div>
            <Badge variant="success">Live preview</Badge>
          </CardHeader>
          <CardContent className="p-0">
            <div className="grid grid-cols-1 gap-3 py-5 sm:grid-cols-3">
              {[
                ["Events", "12"],
                ["Registrations", "1,284"],
                ["Published", "08"],
              ].map(([label, value]) => (
                <Card key={label} variant="muted" className="gap-1 p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-2xl font-bold">{value}</p>
                </Card>
              ))}
            </div>
            <div className="overflow-hidden rounded-md bg-linear-to-br from-primary via-primary to-chart-5 p-5 text-primary-foreground sm:p-6">
              <p className="text-xs font-semibold tracking-widest opacity-80">
                FEATURED EVENT
              </p>
              <h2 className="mt-5 text-2xl font-bold sm:text-3xl">
                Future of Work Summit 2027
              </h2>
              <p className="mt-3 text-sm opacity-85">
                Ideas, people and possibilities — together.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm">
                  <CalendarDays aria-hidden="true" className="size-4" />
                  18 Feb 2027
                </span>
                <span className="rounded-md bg-card px-3 py-2 text-xs font-bold text-primary">
                  Register now
                </span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-md border border-border p-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="rounded-md bg-accent p-2 text-accent-foreground">
                  <Ticket aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Registration activity</p>
                  <p className="text-xs text-muted-foreground">
                    Live attendee management
                  </p>
                </div>
              </div>
              <Globe2
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground"
              />
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="border-t border-border bg-muted/50 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            Everything in one place
          </p>
          <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
            From first idea to final attendee
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base text-muted-foreground">
            A clear workflow for creating, publishing and managing events
            without juggling multiple tools.
          </p>
        </div>
      </section>
    </main>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PublishedEventShowcase,
  PublishedEventsSection,
} from "@/components/landing/published-events";
import { OrganizationIdentity } from "@/components/dashboard/organization-identity";
import { Button } from "@/components/ui/button";
import { getRoleHome, isAppRole } from "@/lib/rbac";
import { routes } from "@/lib/routes";
import { getSession } from "@/server/authz";
import { getPublishedEvents } from "@/server/queries/public-events";

/** Renders the session-aware header navigation inside a Suspense boundary. */
async function HomeNav() {
  await connection();
  const session = await getSession();
  const user =
    session?.user?.orgId && isAppRole(session.user.role)
      ? {
          name: session.user.name?.trim() || "Gatherly user",
          email: session.user.email ?? "",
          logoUrl: session.user.logoUrl ?? null,
          dashboardHref: getRoleHome(session.user.role),
        }
      : null;

  return (
    <nav aria-label="Main navigation" className="flex items-center gap-2">
      {user ? (
        <>
          <OrganizationIdentity
            name={user.name}
            email={user.email}
            logoUrl={user.logoUrl}
            className="max-w-56"
          />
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
  );
}

async function HomeShowcaseSlot() {
  await connection();
  const publishedEvents = await getPublishedEvents();
  return <PublishedEventShowcase events={publishedEvents} />;
}

async function HomePublishedEventsSlot() {
  await connection();
  const publishedEvents = await getPublishedEvents();
  return <PublishedEventsSection events={publishedEvents} />;
}

/** Renders the public home page. */
export default function Home() {
  return (
    <main className="min-h-svh bg-background">
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-4">
        <Link href={routes.home} className="text-2xl font-bold">
          Gatherly<span className="text-primary">.</span>
        </Link>
        <Suspense
          fallback={
            <div className="flex items-center gap-2">
              <Button asChild size="sm" variant="outline">
                <Link href={routes.auth.login}>Log in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href={routes.auth.register}>
                  Get started <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          }
        >
          <HomeNav />
        </Suspense>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-4 px-4 py-8 sm:px-4 sm:py-8 lg:grid-cols-2 lg:gap-4 lg:py-8">
        <div>
          <Badge variant="secondary" className="gap-2 px-3 py-1.5">
            <span aria-hidden="true" className="size-2 rounded-md bg-primary" />{" "}
            THE EVENT PLATFORM FOR TEAMS
          </Badge>
          <h1 className="mt-4 text-4xl leading-tight font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Bring your next big event{" "}
            <span className="text-primary">to life.</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
            Create beautiful event pages, collect registrations and manage every
            attendee — all from one simple workspace.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href={routes.auth.register}>
                Create your first event <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href={routes.auth.login}>Explore dashboard</Link>
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm text-muted-foreground">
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

        <Suspense fallback={<Skeleton className="h-80 w-full rounded-md" />}>
          <HomeShowcaseSlot />
        </Suspense>
      </section>

      <Suspense
        fallback={
          <section className="mx-auto max-w-7xl space-y-4 px-4 py-8">
            <Skeleton className="h-7 w-48" />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-72 w-full" />
              <Skeleton className="h-72 w-full" />
              <Skeleton className="h-72 w-full" />
            </div>
          </section>
        }
      >
        <HomePublishedEventsSlot />
      </Suspense>

      <section className="border-t border-border bg-muted/50 py-6 sm:py-8">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-4">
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

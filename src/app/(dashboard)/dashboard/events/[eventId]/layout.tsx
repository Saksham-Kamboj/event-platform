import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { EventSetupProgressProvider } from "@/components/dashboard/event-setup-progress-provider";
import { EventWorkspaceLoading } from "@/components/dashboard/event-workspace-loading";
import { EventWorkspaceStepBar } from "@/components/dashboard/event-workspace-step-bar";
import { getOwnedEventSetupProgress } from "@/server/queries/event-setup-progress";

/** Loads setup progress inside Suspense so Cache Components can stream workspace pages. */
async function EventWorkspaceShell({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ eventId: string }>;
}>) {
  await connection();
  const { eventId } = await params;
  const progress = await getOwnedEventSetupProgress(eventId);
  if (!progress) notFound();

  return (
    <EventSetupProgressProvider key={eventId} initialProgress={progress}>
      <EventWorkspaceStepBar eventId={eventId} />
      {children}
    </EventSetupProgressProvider>
  );
}

/** Loads setup progress once and preserves it across an event's nested pages. */
export default function EventWorkspaceLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ eventId: string }>;
}>) {
  return (
    <Suspense fallback={<EventWorkspaceLoading />}>
      <EventWorkspaceShell params={params}>{children}</EventWorkspaceShell>
    </Suspense>
  );
}

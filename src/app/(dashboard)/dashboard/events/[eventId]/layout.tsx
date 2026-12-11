import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { EventSetupProgressProvider } from "@/components/dashboard/event-setup-progress-provider";
import { EventWorkspaceStepBar } from "@/components/dashboard/event-workspace-step-bar";
import { getOwnedEventSetupProgress } from "@/server/queries/event-setup-progress";

/** Loads setup progress once and preserves it across an event's nested pages. */
export default async function EventWorkspaceLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ eventId: string }>;
}>) {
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

import { EventEditorStepPage } from "@/components/dashboard/event-editor-step-page";

/** Renders the event details page component. */
export default async function EventDetailsPage({
  params,
}: Readonly<{
  params: Promise<{ eventId: string }>;
}>) {
  const { eventId } = await params;
  return <EventEditorStepPage eventId={eventId} step="details" />;
}

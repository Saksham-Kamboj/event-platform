import { EventEditorStepPage } from "@/components/dashboard/event-editor-step-page";

/** Renders the event media page component. */
export default async function EventMediaPage({
  params,
}: Readonly<{
  params: Promise<{ eventId: string }>;
}>) {
  const { eventId } = await params;
  return <EventEditorStepPage eventId={eventId} step="media" />;
}

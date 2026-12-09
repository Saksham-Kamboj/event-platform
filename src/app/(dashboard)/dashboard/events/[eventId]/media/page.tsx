import { EventEditorStepPage } from "@/components/dashboard/event-editor-step-page";

export default async function EventMediaPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  return <EventEditorStepPage eventId={eventId} step="media" />;
}

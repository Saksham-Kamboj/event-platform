import { EventForm } from "@/components/forms/event-form";

/** Renders the new event page component. */
export default function NewEventPage() {
  return (
    <>
      <div className="mb-4">
        <p className="text-sm font-semibold tracking-wide text-primary">
          EVENT DETAILS
        </p>
        <h1 className="mt-1 text-3xl font-bold">Create a new event</h1>
        <p className="mt-2 text-muted-foreground">
          Follow the steps to add event details, media, tickets, your form and
          landing page before publishing.
        </p>
      </div>
      <EventForm />
    </>
  );
}

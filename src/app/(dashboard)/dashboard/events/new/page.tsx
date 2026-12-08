import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { EventForm } from "@/components/forms/event-form";
export default function NewEventPage() {
  return (
    <>
      <Link
        href="/dashboard"
        className="mb-5 inline-flex items-center gap-1 text-sm text-slate-500"
      >
        <ChevronLeft size={16} /> Back to dashboard
      </Link>
      <div className="mb-6">
        <p className="text-sm font-semibold text-indigo-600">
          EVENT SETUP · 1 OF 5
        </p>
        <h1 className="mt-1 text-3xl font-bold">Create a new event</h1>
        <p className="mt-2 text-slate-500">
          Start with the essential details. You can customize the page and
          tickets next.
        </p>
      </div>
      <EventForm />
    </>
  );
}

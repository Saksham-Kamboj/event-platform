import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { connectDB } from "@/lib/db";
import { RegistrationModel } from "@/models/registration";
import { EventModel } from "@/models/event";
export default async function SuccessPage({
  params,
}: {
  params: Promise<{ slug: string; code: string }>;
}) {
  const { slug, code } = await params;
  await connectDB();
  const event = await EventModel.findOne({ slug }).lean();
  if (!event) notFound();
  const registration = await RegistrationModel.findOne({
    eventId: event._id,
    registrationCode: code,
  }).lean();
  if (!registration) notFound();
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
      <div className="surface w-full max-w-lg p-9 text-center">
        <CheckCircle2 className="mx-auto text-emerald-500" size={54} />
        <h1 className="mt-5 text-3xl font-bold">You’re registered!</h1>
        <p className="mt-2 text-slate-500">
          Your spot for {event.name} is confirmed.
        </p>
        <div className="mt-7 rounded-xl bg-slate-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Registration ID
          </p>
          <p className="mt-2 font-mono text-xl font-bold">
            {registration.registrationCode}
          </p>
          <p className="mt-3 text-sm text-slate-500">
            A confirmation email integration can be configured with Resend.
          </p>
        </div>
        {(event.status === "PUBLISHED" || event.status === "CLOSED") && (
          <Link href={`/event/${slug}`} className="btn btn-primary mt-7">
            Back to event
          </Link>
        )}
      </div>
    </main>
  );
}

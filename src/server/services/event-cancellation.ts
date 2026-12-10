import { sendEventCancellationEmail } from "@/lib/email";
import { getServerEnv } from "@/lib/env";
import { routes } from "@/lib/routes";
import { formatDate, formatTime } from "@/lib/utils";
import { RegistrationModel } from "@/models/registration";

export type CancelledEventSummary = {
  _id: unknown;
  slug: string;
  name: string;
  date: Date;
  startTime: string;
  organizerName?: string;
  contactEmail?: string;
};

const notificationBatchSize = 10;

/** Builds the ticket url value from the supplied inputs. */
function buildTicketUrl(slug: string, code: string) {
  const baseUrl = getServerEnv().AUTH_URL;
  if (!baseUrl) return undefined;
  try {
    return new URL(
      routes.public.registrationSuccess(slug, code),
      baseUrl,
    ).toString();
  } catch {
    return undefined;
  }
}

/** Notifies the relevant event cancellation recipient. */
export async function notifyEventCancellation(event: CancelledEventSummary) {
  const registrations = await RegistrationModel.find({ eventId: event._id })
    .select("name email registrationCode")
    .lean();

  if (!registrations.length) {
    return { total: 0, sent: 0, failed: 0, notConfigured: 0 };
  }

  const eventDate = formatDate(event.date);
  const startTime = formatTime(event.startTime);
  let sent = 0;
  let failed = 0;
  let notConfigured = 0;

  let batchSequence = Promise.resolve();
  for (let i = 0; i < registrations.length; i += notificationBatchSize) {
    const batch = registrations.slice(i, i + notificationBatchSize);
    batchSequence = batchSequence.then(async () => {
      const results = await Promise.allSettled(
        batch.map((registration) =>
          sendEventCancellationEmail({
            email: registration.email,
            name: registration.name,
            eventName: event.name,
            eventDate,
            startTime,
            registrationCode: registration.registrationCode,
            organizerName: event.organizerName,
            contactEmail: event.contactEmail,
            ticketUrl: buildTicketUrl(
              event.slug,
              registration.registrationCode,
            ),
          }),
        ),
      );

      for (const result of results) {
        if (result.status !== "fulfilled") {
          failed += 1;
          continue;
        }
        if (result.value.status === "SENT") sent += 1;
        else if (result.value.status === "NOT_CONFIGURED") notConfigured += 1;
        else failed += 1;
      }
    });
  }
  await batchSequence;

  return { total: registrations.length, sent, failed, notConfigured };
}

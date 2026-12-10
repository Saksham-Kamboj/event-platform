import { connectDB } from "@/lib/db";
import type {
  EventSetupProgress,
  EventSetupStep,
  EventSetupStepStatus,
} from "@/lib/event-workflow";
import { eventIdSchema } from "@/lib/validations/event";
import { EventModel } from "@/models/event";
import { getOrganizationAccess } from "@/server/authz";
import { getOwnedEventPublishReadiness } from "@/server/services/event-publish-readiness";
import { isEventReviewCurrent } from "@/server/services/event-review";

type PersistedProgress = Partial<
  Record<Exclude<EventSetupStep, "review">, EventSetupStepStatus>
>;

/** Builds legacy completion values from the event's current saved data. */
function inferLegacyProgress(
  readiness: NonNullable<
    Awaited<ReturnType<typeof getOwnedEventPublishReadiness>>
  >,
): PersistedProgress {
  const isReady = (section: EventSetupStep | "builder") =>
    !readiness.missing.some((issue) => issue.step === section);
  const eventWasPublished =
    readiness.event.status === "PUBLISHED" ||
    readiness.event.status === "CLOSED" ||
    (readiness.event.registrationCount ?? 0) > 0;

  return {
    details: isReady("details") ? "completed" : "pending",
    media: isReady("media") ? "completed" : "pending",
    tickets: isReady("tickets") ? "completed" : "pending",
    form: isReady("form") ? "completed" : "pending",
    landing: isReady("builder") ? "completed" : "pending",
    publish: eventWasPublished ? "completed" : "pending",
  };
}

/** Returns setup-step status for the authenticated organization-owned event. */
export async function getOwnedEventSetupProgress(
  eventId: string,
): Promise<EventSetupProgress | null> {
  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) return null;

  const access = await getOrganizationAccess();
  if (!access) return null;

  await connectDB();
  const readiness = await getOwnedEventPublishReadiness(
    parsedEventId.data,
    access.organizationId,
  );
  if (!readiness) return null;

  let event = readiness.event;
  let persistedProgress = event.setupProgress as PersistedProgress | undefined;
  const inferredProgress = inferLegacyProgress(readiness);

  if (!persistedProgress) {
    const initialized = await EventModel.findOneAndUpdate(
      {
        _id: event._id,
        organizationId: access.organizationId,
        $or: [{ setupProgress: { $exists: false } }, { setupProgress: null }],
      },
      { $set: { setupProgress: inferredProgress } },
      { returnDocument: "after" },
    )
      .select(
        "setupProgress setupRevision setupChangesPending reviewedSetupRevision reviewedAt status registrationCount",
      )
      .lean();

    if (initialized) {
      event = { ...event, ...initialized };
      persistedProgress = initialized.setupProgress as PersistedProgress;
    } else {
      const latest = await EventModel.findOne({
        _id: event._id,
        organizationId: access.organizationId,
      })
        .select(
          "setupProgress setupRevision setupChangesPending reviewedSetupRevision reviewedAt status registrationCount",
        )
        .lean();
      if (latest) {
        event = { ...event, ...latest };
        persistedProgress = latest.setupProgress as PersistedProgress;
      }
    }
  }

  return {
    details:
      persistedProgress?.details ?? inferredProgress.details ?? "pending",
    media: persistedProgress?.media ?? inferredProgress.media ?? "pending",
    tickets:
      persistedProgress?.tickets ?? inferredProgress.tickets ?? "pending",
    form: persistedProgress?.form ?? inferredProgress.form ?? "pending",
    landing:
      persistedProgress?.landing ?? inferredProgress.landing ?? "pending",
    review:
      readiness.ready && isEventReviewCurrent(event) ? "completed" : "pending",
    publish:
      persistedProgress?.publish ?? inferredProgress.publish ?? "pending",
  };
}

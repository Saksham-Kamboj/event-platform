import { EventModel } from "@/models/event";
import type { EventSetupStep } from "@/lib/event-workflow";

type PersistedSetupStep = Exclude<EventSetupStep, "review">;

type ReviewState = {
  setupRevision?: number | null;
  reviewedSetupRevision?: number | null;
  setupChangesPending?: number | null;
};

/** Returns whether review metadata matches the current saved setup revision. */
export function isEventReviewCurrent(event: ReviewState) {
  return (
    (event.setupChangesPending ?? 0) === 0 &&
    event.reviewedSetupRevision !== undefined &&
    event.reviewedSetupRevision !== null &&
    event.reviewedSetupRevision === (event.setupRevision ?? 0)
  );
}

/** Starts a setup write and prevents review until the write is settled. */
export async function beginEventSetupChange(
  eventId: string,
  organizationId?: string,
) {
  const result = await EventModel.updateOne(
    { _id: eventId, ...(organizationId ? { organizationId } : {}) },
    {
      $inc: { setupRevision: 1, setupChangesPending: 1 },
      $unset: {
        reviewedSetupRevision: 1,
        reviewedBy: 1,
        reviewedAt: 1,
      },
    },
  );

  return result.matchedCount > 0;
}

/** Finishes a setup write and advances revision after its data is persisted. */
export async function finishEventSetupChange(
  eventId: string,
  organizationId?: string,
  completedStep?: PersistedSetupStep,
) {
  const result = await EventModel.updateOne(
    {
      _id: eventId,
      ...(organizationId ? { organizationId } : {}),
      setupChangesPending: { $gt: 0 },
    },
    {
      $inc: { setupRevision: 1, setupChangesPending: -1 },
      ...(completedStep
        ? { $set: { [`setupProgress.${completedStep}`]: "completed" } }
        : {}),
      $unset: {
        reviewedSetupRevision: 1,
        reviewedBy: 1,
        reviewedAt: 1,
      },
    },
  );

  return result.matchedCount > 0;
}

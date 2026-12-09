import { randomUUID } from "node:crypto";
import type { ClientSession } from "mongoose";
import { createDefaultLandingPage } from "@/lib/landing-page-defaults";
import { defaultRegistrationFields } from "@/lib/validations/registration-form";
import { EventModel } from "@/models/event";
import { FormFieldModel } from "@/models/form-field";
import { LandingPageModel } from "@/models/landing-page";
import { TicketCategoryModel } from "@/models/ticket-category";
import { createEventSetup } from "@/server/services/event-setup";

type CreateEventRecordsInput = {
  eventData: Record<string, unknown>;
  organizationId: string;
  slug: string;
  ticketQuantity: number;
};

function isUnsupportedTransaction(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 20
  );
}

function isDuplicateKey(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function makeAdapter(
  input: CreateEventRecordsInput,
  session: ClientSession | null,
  onCreated: (
    event: Awaited<ReturnType<typeof EventModel.create>>[number],
  ) => void,
) {
  return {
    transaction: <T>(
      work: (activeSession: ClientSession | null) => Promise<T>,
    ) => (session ? session.withTransaction(() => work(session)) : work(null)),
    async createEvent(activeSession: ClientSession | null) {
      const [event] = await EventModel.create(
        [
          {
            ...input.eventData,
            slug: input.slug,
            organizationId: input.organizationId,
            status: "DRAFT",
          },
        ],
        activeSession ? { session: activeSession } : {},
      );
      onCreated(event);
      return event;
    },
    async createDefaultTicket(
      event: { _id: unknown },
      activeSession: ClientSession | null,
    ) {
      await TicketCategoryModel.create(
        [
          {
            eventId: event._id,
            name: "General Admission",
            quantity: input.ticketQuantity,
            order: 0,
          },
        ],
        activeSession ? { session: activeSession } : {},
      );
    },
    async createDefaultFields(
      event: { _id: unknown },
      activeSession: ClientSession | null,
    ) {
      await FormFieldModel.insertMany(
        defaultRegistrationFields.map((field) => ({
          ...field,
          eventId: event._id,
        })),
        activeSession ? { session: activeSession } : {},
      );
    },
    async createLandingPage(
      event: {
        _id: unknown;
        name: string;
        description: string;
        venue?: string;
        bannerUrl?: string;
      },
      activeSession: ClientSession | null,
    ) {
      await LandingPageModel.create(
        [
          {
            eventId: event._id,
            ...createDefaultLandingPage(event),
          },
        ],
        activeSession ? { session: activeSession } : {},
      );
    },
  };
}

async function cleanupIncompleteEvent(
  event: Awaited<ReturnType<typeof EventModel.create>>[number],
) {
  const results = await Promise.allSettled([
    TicketCategoryModel.deleteMany({ eventId: event._id }),
    FormFieldModel.deleteMany({ eventId: event._id }),
    LandingPageModel.deleteOne({ eventId: event._id }),
    EventModel.deleteOne({
      _id: event._id,
      organizationId: event.organizationId,
    }),
  ]);
  if (results.some((result) => result.status === "rejected")) {
    console.error("Event setup rollback was incomplete", {
      correlationId: randomUUID(),
    });
  }
}

export async function createEventWithDefaults(input: CreateEventRecordsInput) {
  const session = await EventModel.db.startSession();
  let event: Awaited<ReturnType<typeof EventModel.create>>[number] | undefined;
  try {
    try {
      return await createEventSetup(
        makeAdapter(input, session, (created) => {
          event = created;
        }),
      );
    } catch (error) {
      if (!isUnsupportedTransaction(error)) throw error;
    }
  } finally {
    await session.endSession();
  }

  event = undefined;
  try {
    return await createEventSetup(
      makeAdapter(input, null, (created) => {
        event = created;
      }),
    );
  } catch (error) {
    if (event) await cleanupIncompleteEvent(event);
    if (isDuplicateKey(error)) throw error;
    throw error;
  }
}

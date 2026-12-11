import { randomUUID } from "node:crypto";
import type { ClientSession } from "mongoose";
import {
  createDefaultLandingPage,
  type LandingContactDefaults,
} from "@/lib/landing-page-defaults";
import { defaultRegistrationFields } from "@/lib/validations/registration-form";
import { EventModel } from "@/models/event";
import { FormFieldModel } from "@/models/form-field";
import { LandingPageModel } from "@/models/landing-page";
import { OrganizationModel } from "@/models/organization";
import { TicketCategoryModel } from "@/models/ticket-category";
import { createEventSetup } from "@/server/services/event-setup";

type CreateEventRecordsInput = {
  eventData: Record<string, unknown>;
  organizationId: string;
  slug: string;
  ticketQuantity: number;
  contactDefaults?: LandingContactDefaults;
};

/** Identifies the MongoDB error that indicates transactions are unavailable. */
function isUnsupportedTransaction(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 20
  );
}

/** Identifies duplicate-key errors raised while creating event setup records. */
function isDuplicateKey(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

/** Creates the adapter value required by this feature. */
function makeAdapter(
  input: CreateEventRecordsInput,
  session: ClientSession | null,
  onCreated: (
    event: Awaited<ReturnType<typeof EventModel.create>>[number],
  ) => void,
) {
  return {
    /** Runs the supplied reservation work inside a MongoDB transaction. */
    transaction: <T>(
      work: (activeSession: ClientSession | null) => Promise<T>,
    ) => (session ? session.withTransaction(() => work(session)) : work(null)),
    /** Creates the event record or value required by this feature. */
    async createEvent(activeSession: ClientSession | null) {
      const [event] = await EventModel.create(
        [
          {
            ...input.eventData,
            ...(input.contactDefaults?.organizerName
              ? { organizerName: input.contactDefaults.organizerName }
              : {}),
            ...(input.contactDefaults?.email
              ? { contactEmail: input.contactDefaults.email }
              : {}),
            ...(input.contactDefaults?.phone
              ? { contactPhone: input.contactDefaults.phone }
              : {}),
            slug: input.slug,
            organizationId: input.organizationId,
            status: "DRAFT",
            setupProgress: {
              details: "completed",
              media: "pending",
              tickets: "pending",
              form: "pending",
              landing: "pending",
              publish: "pending",
            },
          },
        ],
        activeSession ? { session: activeSession } : {},
      );
      onCreated(event);
      return event;
    },
    /** Creates the default ticket record or value required by this feature. */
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
    /** Creates the default fields record or value required by this feature. */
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
    /** Creates the landing page record or value required by this feature. */
    async createLandingPage(
      event: { _id: unknown },
      activeSession: ClientSession | null,
    ) {
      await LandingPageModel.create(
        [
          {
            eventId: event._id,
            ...createDefaultLandingPage(input.contactDefaults),
          },
        ],
        activeSession ? { session: activeSession } : {},
      );
    },
  };
}

/** Removes partial event records left by an unsuccessful setup operation. */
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

/** Creates the event with defaults record or value required by this feature. */
export async function createEventWithDefaults(input: CreateEventRecordsInput) {
  let contactDefaults = input.contactDefaults;
  if (!contactDefaults) {
    const organization = await OrganizationModel.findById(input.organizationId)
      .select("name email phone")
      .lean();
    if (organization) {
      contactDefaults = {
        organizerName: organization.name,
        email: organization.email,
        phone: organization.phone,
      };
    }
  }
  const enrichedInput: CreateEventRecordsInput = {
    ...input,
    contactDefaults,
  };

  const session = await EventModel.db.startSession();
  let event: Awaited<ReturnType<typeof EventModel.create>>[number] | undefined;
  try {
    try {
      return await createEventSetup(
        makeAdapter(enrichedInput, session, (created) => {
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
      makeAdapter(enrichedInput, null, (created) => {
        event = created;
      }),
    );
  } catch (error) {
    if (event) await cleanupIncompleteEvent(event);
    if (isDuplicateKey(error)) throw error;
    throw error;
  }
}

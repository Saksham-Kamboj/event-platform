import { randomBytes } from "node:crypto";
import type { ClientSession } from "mongoose";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
import { TicketCategoryModel } from "@/models/ticket-category";
import { acceptsRegistrations, isPublicEventStatus } from "@/lib/event-status";
import type { RegistrationFieldSnapshot } from "@/server/services/registration-form-history";

export type RegistrationEvent = {
  id: string;
  organizationId?: string;
  slug: string;
  name: string;
  category?: string;
  mode?: "ONLINE" | "OFFLINE";
  date: Date;
  startTime: string;
  endTime: string;
  status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  registrationStart?: Date | null;
  registrationEnd?: Date | null;
  maxRegistrations?: number | null;
  venue?: string;
  meetingLink?: string;
  organizerName?: string;
  contactEmail?: string;
  contactPhone?: string;
};

export type RegistrationTicket = { id: string; name: string };
export type RegistrationRecord = { id: string; registrationCode: string };

export type RegistrationReservationErrorCode =
  | "EVENT_UNAVAILABLE"
  | "REGISTRATION_CLOSED"
  | "REGISTRATION_NOT_OPEN"
  | "DUPLICATE_EMAIL"
  | "TICKET_UNAVAILABLE"
  | "EVENT_FULL";

export class RegistrationReservationError extends Error {
  constructor(readonly code: RegistrationReservationErrorCode) {
    super(code);
    this.name = "RegistrationReservationError";
  }
}

export type RegistrationReservationAdapter<Session> = {
  transaction<T>(work: (session: Session) => Promise<T>): Promise<T>;
  getEvent(slug: string, session: Session): Promise<RegistrationEvent | null>;
  hasDuplicate(
    eventId: string,
    email: string,
    session: Session,
  ): Promise<boolean>;
  reserveTicket(
    eventId: string,
    ticketId: string,
    session: Session,
  ): Promise<RegistrationTicket | null>;
  reserveEvent(
    event: RegistrationEvent,
    now: Date,
    session: Session,
  ): Promise<boolean>;
  createRegistration(
    input: {
      eventId: string;
      ticketId: string;
      registrationCode: string;
      name: string;
      email: string;
      phone: string;
      answers: Record<string, unknown>;
      formFieldSnapshots?: RegistrationFieldSnapshot[];
    },
    session: Session,
  ): Promise<RegistrationRecord>;
  rollbackReservation(
    eventId: string,
    ticketId: string,
    rollbackEvent: boolean,
  ): Promise<void>;
};

type RegistrationReservationInput = {
  slug: string;
  ticketId: string;
  registrationCode: string;
  name: string;
  email: string;
  phone: string;
  answers: Record<string, unknown>;
  formFieldSnapshots?: RegistrationFieldSnapshot[];
};

function isUnsupportedTransaction(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 20
  );
}

export async function reserveRegistration<Session>(
  adapter: RegistrationReservationAdapter<Session | null>,
  input: RegistrationReservationInput,
) {
  async function execute(session: Session | null) {
    const event = await adapter.getEvent(input.slug, session);
    if (!event || !isPublicEventStatus(event.status)) {
      throw new RegistrationReservationError("EVENT_UNAVAILABLE");
    }
    if (!acceptsRegistrations(event.status)) {
      throw new RegistrationReservationError("REGISTRATION_CLOSED");
    }

    const now = new Date();
    if (event.registrationStart && event.registrationStart > now) {
      throw new RegistrationReservationError("REGISTRATION_NOT_OPEN");
    }
    if (event.registrationEnd && event.registrationEnd < now) {
      throw new RegistrationReservationError("REGISTRATION_CLOSED");
    }
    if (await adapter.hasDuplicate(event.id, input.email, session)) {
      throw new RegistrationReservationError("DUPLICATE_EMAIL");
    }

    const ticket = await adapter.reserveTicket(
      event.id,
      input.ticketId,
      session,
    );
    if (!ticket) {
      throw new RegistrationReservationError("TICKET_UNAVAILABLE");
    }

    let eventReserved = false;
    try {
      eventReserved = await adapter.reserveEvent(event, now, session);
      if (!eventReserved) {
        const latestEvent = await adapter.getEvent(input.slug, session);
        if (!latestEvent || !isPublicEventStatus(latestEvent.status)) {
          throw new RegistrationReservationError("EVENT_UNAVAILABLE");
        }
        if (!acceptsRegistrations(latestEvent.status)) {
          throw new RegistrationReservationError("REGISTRATION_CLOSED");
        }
        if (
          latestEvent.registrationStart &&
          latestEvent.registrationStart > now
        ) {
          throw new RegistrationReservationError("REGISTRATION_NOT_OPEN");
        }
        if (latestEvent.registrationEnd && latestEvent.registrationEnd < now) {
          throw new RegistrationReservationError("REGISTRATION_CLOSED");
        }
        throw new RegistrationReservationError("EVENT_FULL");
      }

      const registration = await adapter.createRegistration(
        {
          eventId: event.id,
          ticketId: ticket.id,
          registrationCode: input.registrationCode,
          name: input.name,
          email: input.email,
          phone: input.phone,
          answers: input.answers,
          formFieldSnapshots: input.formFieldSnapshots ?? [],
        },
        session,
      );
      return { event, ticket, registration };
    } catch (error) {
      if (session === null) {
        try {
          await adapter.rollbackReservation(event.id, ticket.id, eventReserved);
        } catch {
          console.error("Registration reservation rollback failed");
        }
      }
      throw error;
    }
  }

  try {
    return await adapter.transaction(execute);
  } catch (error) {
    if (!isUnsupportedTransaction(error)) throw error;
    return execute(null);
  }
}

export function createMongoRegistrationReservationAdapter(): RegistrationReservationAdapter<ClientSession | null> {
  return {
    async transaction<T>(
      work: (activeSession: ClientSession | null) => Promise<T>,
    ): Promise<T> {
      const session = await EventModel.db.startSession();
      try {
        return await session.withTransaction<T>(() => work(session));
      } finally {
        await session.endSession();
      }
    },
    async getEvent(slug, session) {
      const query = EventModel.findOne({ slug })
        .select(
          "organizationId name slug category mode date startTime endTime status registrationStart registrationEnd maxRegistrations registrationCount venue meetingLink organizerName contactEmail contactPhone",
        )
        .lean();
      if (session) query.session(session);
      const event = await query;
      if (!event) return null;
      return {
        id: event._id.toString(),
        organizationId: event.organizationId?.toString(),
        slug: event.slug,
        name: event.name,
        category: event.category,
        mode: event.mode,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        status: event.status,
        registrationStart: event.registrationStart,
        registrationEnd: event.registrationEnd,
        maxRegistrations: event.maxRegistrations,
        venue: event.venue,
        meetingLink: event.meetingLink,
        organizerName: event.organizerName,
        contactEmail: event.contactEmail,
        contactPhone: event.contactPhone,
      };
    },
    async hasDuplicate(eventId, email, session) {
      const query = RegistrationModel.exists({ eventId, email });
      if (session) query.session(session);
      return Boolean(await query);
    },
    async reserveTicket(eventId, ticketId, session) {
      const query = TicketCategoryModel.findOneAndUpdate(
        {
          _id: ticketId,
          eventId,
          isActive: { $ne: false },
          $expr: { $lt: [{ $ifNull: ["$soldCount", 0] }, "$quantity"] },
        },
        { $inc: { soldCount: 1 } },
        { returnDocument: "after", ...(session ? { session } : {}) },
      )
        .select("name")
        .lean();
      const ticket = await query;
      return ticket ? { id: ticket._id.toString(), name: ticket.name } : null;
    },
    async reserveEvent(event, now, session) {
      const query = EventModel.findOneAndUpdate(
        {
          _id: event.id,
          status: "PUBLISHED",
          $and: [
            {
              $or: [
                { registrationStart: { $exists: false } },
                { registrationStart: null },
                { registrationStart: { $lte: now } },
              ],
            },
            {
              $or: [
                { registrationEnd: { $exists: false } },
                { registrationEnd: null },
                { registrationEnd: { $gte: now } },
              ],
            },
            {
              $or: [
                { maxRegistrations: { $exists: false } },
                { maxRegistrations: null },
                {
                  $expr: {
                    $lt: [
                      { $ifNull: ["$registrationCount", 0] },
                      "$maxRegistrations",
                    ],
                  },
                },
              ],
            },
          ],
        },
        { $inc: { registrationCount: 1 } },
        { returnDocument: "after", ...(session ? { session } : {}) },
      )
        .select("_id")
        .lean();
      return Boolean(await query);
    },
    async createRegistration(input, session) {
      const [registration] = await RegistrationModel.create(
        [
          {
            eventId: input.eventId,
            ticketCategoryId: input.ticketId,
            registrationCode: input.registrationCode,
            name: input.name,
            email: input.email,
            phone: input.phone,
            answers: input.answers,
            formFieldSnapshots: input.formFieldSnapshots ?? [],
          },
        ],
        session ? { session } : {},
      );
      return {
        id: registration._id.toString(),
        registrationCode: registration.registrationCode,
      };
    },
    async rollbackReservation(eventId, ticketId, rollbackEvent) {
      const results = await Promise.allSettled([
        TicketCategoryModel.updateOne(
          { _id: ticketId, eventId, soldCount: { $gt: 0 } },
          { $inc: { soldCount: -1 } },
        ),
        ...(rollbackEvent
          ? [
              EventModel.updateOne(
                { _id: eventId, registrationCount: { $gt: 0 } },
                { $inc: { registrationCount: -1 } },
              ),
            ]
          : []),
      ]);
      if (results.some((result) => result.status === "rejected")) {
        console.error("Registration reservation rollback was incomplete");
      }
    },
  };
}

export function createRegistrationCode() {
  return `GT${Date.now().toString().slice(-6)}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

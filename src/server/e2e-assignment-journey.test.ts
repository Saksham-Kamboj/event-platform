import assert from "node:assert/strict";
import { before, mock, test } from "node:test";
import QRCode from "qrcode";
import {
  acceptsRegistrations,
  isPublicEventStatus,
  type EventStatus,
} from "@/lib/event-status";
import { authorizeDashboardPath } from "@/lib/rbac";
import {
  createRegistrationSchema,
  defaultRegistrationFields,
  type RegistrationField,
} from "@/lib/validations/registration-form";
import {
  administratorScope,
  organizationScope,
} from "@/server/authorization-scope";
import {
  createEventSetup,
  type EventSetupAdapter,
} from "@/server/services/event-setup";
import {
  buildExportAnswerColumns,
  createRegistrationFieldSnapshots,
  resolveParticipantAnswerFields,
  type RegistrationFieldSnapshot,
} from "@/server/services/registration-form-history";
import {
  createRegistrationCode,
  RegistrationReservationError,
  reserveRegistration,
  type RegistrationReservationAdapter,
} from "@/server/services/registration-reservation";
import {
  deleteTicketCategoryLifecycle,
  setTicketCategoryActiveLifecycle,
  type LifecycleTicketCategory,
  type TicketCategoryLifecycleStore,
} from "@/server/services/ticket-category-lifecycle";

const sentEmails: Record<string, unknown>[] = [];

mock.module("@/lib/env", {
  exports: {
    getServerEnv: () => ({
      SMTP_HOST: "smtp.example.test",
      SMTP_PORT: 587,
      SMTP_SECURE: false,
      SMTP_USER: "mailer",
      SMTP_PASSWORD: "secret",
      EMAIL_FROM: "Gatherly <events@example.test>",
    }),
  },
});

mock.module("nodemailer", {
  exports: {
    createTransport() {
      return {
        async sendMail(message: Record<string, unknown>) {
          sentEmails.push(message);
        },
      };
    },
  },
});

let emailService: typeof import("@/lib/email");

before(async () => {
  emailService = await import("@/lib/email");
});

type StoredEvent = {
  id: string;
  organizationId: string;
  slug: string;
  name: string;
  date: Date;
  startTime: string;
  endTime: string;
  status: EventStatus;
  maxRegistrations: number;
  registrationCount: number;
  venue?: string;
};

type StoredRegistration = {
  id: string;
  eventId: string;
  ticketId: string;
  registrationCode: string;
  name: string;
  email: string;
  phone: string;
  answers: Record<string, unknown>;
  formFieldSnapshots: RegistrationFieldSnapshot[];
};

test("organizer-to-attendee E2E assignment journey works end-to-end with isolation and lifecycle safeguards", async () => {
  sentEmails.length = 0;

  // 1. Organizer session and RBAC checks
  const orgAccess = organizationScope({
    role: "ORG",
    orgId: "org-1",
    name: "Tech Club",
  });
  const otherOrgAccess = organizationScope({
    role: "ORG",
    orgId: "org-2",
    name: "Other Club",
  });
  const adminAccess = administratorScope({
    role: "ADMIN",
    orgId: "admin-1",
  });
  assert.equal(orgAccess?.organizationId, "org-1");
  assert.equal(otherOrgAccess?.organizationId, "org-2");
  assert.equal(adminAccess?.administratorId, "admin-1");
  assert.equal(
    authorizeDashboardPath("ORG", "/dashboard/events/new", true).allowed,
    true,
  );
  assert.equal(
    authorizeDashboardPath("ORG", "/dashboard/admin/organizations", true)
      .allowed,
    false,
  );

  // Shared in-memory backend state representing MongoDB collections
  const state: {
    events: StoredEvent[];
    tickets: (LifecycleTicketCategory & { eventId: string })[];
    fields: RegistrationField[];
    landingReady: boolean;
    registrations: StoredRegistration[];
  } = {
    events: [],
    tickets: [],
    fields: [],
    landingReady: false,
    registrations: [],
  };

  const generalTicketId = "507f1f77bcf86cd799439011";
  const vipTicketId = "507f1f77bcf86cd799439012";
  const unusedTicketId = "507f1f77bcf86cd799439013";

  // 2. Event creation with default ticket, fields, and landing page
  const setupAdapter: EventSetupAdapter<null, { id: string; slug: string }> = {
    async transaction(work) {
      return work(null);
    },
    async createEvent() {
      const event: StoredEvent = {
        id: "event-1",
        organizationId: orgAccess!.organizationId,
        slug: "gatherly-tech-summit",
        name: "Gatherly Tech Summit",
        date: new Date("2027-02-06T00:00:00.000Z"),
        startTime: "10:00",
        endTime: "17:00",
        status: "DRAFT",
        maxRegistrations: 25,
        registrationCount: 0,
        venue: "Gatherly Hall",
      };
      state.events.push(event);
      return { id: event.id, slug: event.slug };
    },
    async createDefaultTicket(event) {
      state.tickets.push({
        id: generalTicketId,
        eventId: event.id,
        name: "General Admission",
        description: "Standard access",
        quantity: 25,
        soldCount: 0,
        isActive: true,
        order: 0,
      });
    },
    async createDefaultFields() {
      state.fields = defaultRegistrationFields.map((field) => ({ ...field }));
    },
    async createLandingPage() {
      state.landingReady = true;
    },
  };

  const created = await createEventSetup(setupAdapter);

  assert.equal(created.slug, "gatherly-tech-summit");
  assert.equal(state.landingReady, true);
  assert.equal(state.tickets.length, 1);

  // 3. Add extra ticket categories (VIP + unused Early Bird) and dynamic form fields
  state.tickets.push(
    {
      id: vipTicketId,
      eventId: created.id,
      name: "VIP Pass",
      description: "Front row seating",
      quantity: 10,
      soldCount: 0,
      isActive: true,
      order: 1,
    },
    {
      id: unusedTicketId,
      eventId: created.id,
      name: "Unused Tier",
      description: "To be removed",
      quantity: 5,
      soldCount: 0,
      isActive: true,
      order: 2,
    },
  );

  const customFields: RegistrationField[] = [
    ...defaultRegistrationFields,
    {
      key: "custom_size",
      label: "T-Shirt Size",
      type: "select",
      required: true,
      options: ["S", "M", "L"],
      validation: {},
      order: 3,
    },
    {
      key: "custom_org",
      label: "College or Company",
      type: "text",
      required: false,
      options: [],
      validation: { maxLength: 100 },
      order: 4,
    },
  ];
  state.fields = customFields;

  // 4. Draft event rejects public registration before publish
  const reservationAdapter: RegistrationReservationAdapter<null> = {
    async transaction(work) {
      return work(null);
    },
    async getEvent(slug) {
      return state.events.find((event) => event.slug === slug) ?? null;
    },
    async hasDuplicate(eventId, email) {
      return state.registrations.some(
        (reg) => reg.eventId === eventId && reg.email === email,
      );
    },
    async reserveTicket(eventId, ticketId) {
      const ticket = state.tickets.find(
        (candidate) =>
          candidate.id === ticketId &&
          candidate.eventId === eventId &&
          candidate.isActive &&
          candidate.soldCount < candidate.quantity,
      );
      if (!ticket) return null;
      ticket.soldCount += 1;
      return { id: ticket.id, name: ticket.name };
    },
    async reserveEvent(event) {
      const stored = state.events.find(
        (candidate) => candidate.id === event.id,
      );
      if (!stored || stored.status !== "PUBLISHED") return false;
      if (stored.registrationCount >= stored.maxRegistrations) return false;
      stored.registrationCount += 1;
      return true;
    },
    async createRegistration(input) {
      const registration: StoredRegistration = {
        id: `reg-${state.registrations.length + 1}`,
        eventId: input.eventId,
        ticketId: input.ticketId,
        registrationCode: input.registrationCode,
        name: input.name,
        email: input.email,
        phone: input.phone,
        answers: input.answers,
        formFieldSnapshots: input.formFieldSnapshots ?? [],
      };
      state.registrations.push(registration);
      return {
        id: registration.id,
        registrationCode: registration.registrationCode,
      };
    },
    async rollbackReservation(eventId, ticketId, rollbackEvent) {
      const ticket = state.tickets.find(
        (item) => item.id === ticketId && item.eventId === eventId,
      );
      if (ticket && ticket.soldCount > 0) ticket.soldCount -= 1;
      if (rollbackEvent) {
        const event = state.events.find((item) => item.id === eventId);
        if (event && event.registrationCount > 0) event.registrationCount -= 1;
      }
    },
  };

  await assert.rejects(
    reserveRegistration(reservationAdapter, {
      slug: created.slug,
      ticketId: vipTicketId,
      registrationCode: createRegistrationCode(),
      name: "Aarav Sharma",
      email: "aarav@example.com",
      phone: "+91 9811111111",
      answers: { custom_size: "M" },
      formFieldSnapshots: createRegistrationFieldSnapshots(state.fields),
    }),
    (error: unknown) =>
      error instanceof RegistrationReservationError &&
      error.code === "EVENT_UNAVAILABLE",
  );

  // 5. Publish event and verify visitor registration, email confirmation, QR ticket, and duplicate guard
  const eventRecord = state.events[0]!;
  eventRecord.status = "PUBLISHED";
  assert.equal(isPublicEventStatus(eventRecord.status), true);
  assert.equal(acceptsRegistrations(eventRecord.status), true);

  const visitorSubmission = {
    name: "Aarav Sharma",
    email: "aarav@example.com",
    phone: "+91 9811111111",
    ticketCategoryId: vipTicketId,
    custom_size: "M",
    custom_org: "Gatherly Labs",
  };
  const parsedForm = createRegistrationSchema(state.fields).safeParse(
    visitorSubmission,
  );
  assert.equal(parsedForm.success, true);

  const reservation = await reserveRegistration(reservationAdapter, {
    slug: created.slug,
    ticketId: visitorSubmission.ticketCategoryId,
    registrationCode: createRegistrationCode(),
    name: visitorSubmission.name,
    email: visitorSubmission.email,
    phone: visitorSubmission.phone,
    answers: {
      custom_size: visitorSubmission.custom_size,
      custom_org: visitorSubmission.custom_org,
    },
    formFieldSnapshots: createRegistrationFieldSnapshots(state.fields),
  });

  const emailStatus = await emailService.sendRegistrationConfirmationEmail({
    email: visitorSubmission.email,
    name: visitorSubmission.name,
    eventName: reservation.event.name,
    eventDate: reservation.event.date.toISOString().slice(0, 10),
    startTime: reservation.event.startTime,
    ticketName: reservation.ticket.name,
    registrationCode: reservation.registration.registrationCode,
    venue: reservation.event.venue,
  });
  const qrDataUrl = await QRCode.toDataURL(
    reservation.registration.registrationCode,
  );

  assert.equal(emailStatus.status, "SENT");
  assert.equal(sentEmails.length, 1);
  assert.ok(qrDataUrl.startsWith("data:image/png;base64,"));
  assert.equal(eventRecord.registrationCount, 1);
  assert.equal(state.tickets.find((t) => t.id === vipTicketId)?.soldCount, 1);

  // Duplicate email rejected without consuming extra capacity
  await assert.rejects(
    reserveRegistration(reservationAdapter, {
      slug: created.slug,
      ticketId: vipTicketId,
      registrationCode: createRegistrationCode(),
      name: visitorSubmission.name,
      email: visitorSubmission.email,
      phone: visitorSubmission.phone,
      answers: { custom_size: "M" },
      formFieldSnapshots: createRegistrationFieldSnapshots(state.fields),
    }),
    (error: unknown) =>
      error instanceof RegistrationReservationError &&
      error.code === "DUPLICATE_EMAIL",
  );
  assert.equal(eventRecord.registrationCount, 1);

  // 6. Ticket lifecycle: delete empty unused tier, reject deleting sold VIP tier, archive sold VIP tier
  const lifecycleStore: TicketCategoryLifecycleStore = {
    async getOwnedEvent(eventId, organizationId) {
      const event = state.events.find(
        (candidate) =>
          candidate.id === eventId &&
          candidate.organizationId === organizationId,
      );
      return event
        ? { id: event.id, slug: event.slug, status: event.status }
        : null;
    },
    async listCategories(eventId) {
      return state.tickets
        .filter((ticket) => ticket.eventId === eventId)
        .map(
          ({
            id,
            name,
            description,
            quantity,
            soldCount,
            isActive,
            order,
          }) => ({
            id,
            name,
            description,
            quantity,
            soldCount,
            isActive,
            order,
          }),
        );
    },
    async countRegistrations(eventId, categoryId) {
      return state.registrations.filter(
        (reg) => reg.eventId === eventId && reg.ticketId === categoryId,
      ).length;
    },
    async deleteEmptyCategory(eventId, categoryId) {
      const idx = state.tickets.findIndex(
        (ticket) =>
          ticket.eventId === eventId &&
          ticket.id === categoryId &&
          ticket.soldCount === 0,
      );
      if (idx === -1) return false;
      state.tickets.splice(idx, 1);
      return true;
    },
    async setCategoryActive(eventId, categoryId, isActive) {
      const ticket = state.tickets.find(
        (item) => item.eventId === eventId && item.id === categoryId,
      );
      if (!ticket) return null;
      ticket.isActive = isActive;
      return {
        id: ticket.id,
        name: ticket.name,
        description: ticket.description,
        quantity: ticket.quantity,
        soldCount: ticket.soldCount,
        isActive: ticket.isActive,
        order: ticket.order,
      };
    },
  };

  // Cross-org delete is denied
  const crossOrgDelete = await deleteTicketCategoryLifecycle(
    created.id,
    otherOrgAccess!.organizationId,
    unusedTicketId,
    lifecycleStore,
  );
  assert.deepEqual(crossOrgDelete, { ok: false, error: "Event not found" });

  // Owner deletes unused category
  const emptyDelete = await deleteTicketCategoryLifecycle(
    created.id,
    orgAccess!.organizationId,
    unusedTicketId,
    lifecycleStore,
  );
  assert.equal(emptyDelete.ok, true);

  // Sold VIP category cannot be deleted, but can be archived while General remains active
  const soldDelete = await deleteTicketCategoryLifecycle(
    created.id,
    orgAccess!.organizationId,
    vipTicketId,
    lifecycleStore,
  );
  assert.equal(soldDelete.ok, false);

  const archivedVip = await setTicketCategoryActiveLifecycle(
    created.id,
    orgAccess!.organizationId,
    vipTicketId,
    false,
    lifecycleStore,
  );
  assert.equal(archivedVip.ok, true);

  // Archived VIP category rejects new registrations
  await assert.rejects(
    reserveRegistration(reservationAdapter, {
      slug: created.slug,
      ticketId: vipTicketId,
      registrationCode: createRegistrationCode(),
      name: "Neha Verma",
      email: "neha@example.com",
      phone: "+91 9822222222",
      answers: { custom_size: "L" },
      formFieldSnapshots: createRegistrationFieldSnapshots(state.fields),
    }),
    (error: unknown) =>
      error instanceof RegistrationReservationError &&
      error.code === "TICKET_UNAVAILABLE",
  );

  // 7. Organizer edits form after registration; historical labels & CSV export stay intact
  const editedFields: RegistrationField[] = [
    ...defaultRegistrationFields,
    {
      key: "custom_size",
      label: "Hoodie Size",
      type: "select",
      required: true,
      options: ["S", "M", "L"],
      validation: {},
      order: 3,
    },
  ];

  const savedRegistration = state.registrations[0]!;
  const detailFields = resolveParticipantAnswerFields({
    snapshots: savedRegistration.formFieldSnapshots,
    currentFields: editedFields,
    answers: savedRegistration.answers,
  });
  assert.deepEqual(
    detailFields.map((field) => field.label),
    ["T-Shirt Size", "College or Company"],
  );

  const exportRows = [
    {
      id: savedRegistration.id,
      snapshots: savedRegistration.formFieldSnapshots,
      answers: new Map(Object.entries(savedRegistration.answers)),
    },
  ];
  const { columns, getCellForRegistration } = buildExportAnswerColumns({
    currentFields: editedFields,
    registrations: exportRows,
  });
  assert.deepEqual(
    columns.map((column) => column.label),
    ["Hoodie Size", "T-Shirt Size", "College or Company"],
  );
  assert.deepEqual(
    columns.map(
      (column) => getCellForRegistration(exportRows[0]!, column).value,
    ),
    [undefined, "M", "Gatherly Labs"],
  );

  // 8. Close registrations -> page stays visible, new registrations rejected
  eventRecord.status = "CLOSED";
  assert.equal(isPublicEventStatus(eventRecord.status), true);
  assert.equal(acceptsRegistrations(eventRecord.status), false);
  await assert.rejects(
    reserveRegistration(reservationAdapter, {
      slug: created.slug,
      ticketId: generalTicketId,
      registrationCode: createRegistrationCode(),
      name: "Neha Verma",
      email: "neha@example.com",
      phone: "+91 9822222222",
      answers: { custom_size: "S" },
      formFieldSnapshots: createRegistrationFieldSnapshots(editedFields),
    }),
    (error: unknown) =>
      error instanceof RegistrationReservationError &&
      error.code === "REGISTRATION_CLOSED",
  );
});

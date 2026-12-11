import type { EventSection } from "@/lib/routes";
import { EventModel } from "@/models/event";
import { FormFieldModel } from "@/models/form-field";
import { LandingPageModel } from "@/models/landing-page";
import { TicketCategoryModel } from "@/models/ticket-category";

export type PublishChecklistIssue = {
  step: EventSection;
  stepLabel: string;
  message: string;
};

type ReadinessInput = {
  event: {
    name?: string | null;
    category?: string | null;
    description?: string | null;
    date?: Date | null;
    startTime?: string | null;
    endTime?: string | null;
    mode?: "ONLINE" | "OFFLINE" | (string & {}) | null;
    venue?: string | null;
    meetingLink?: string | null;
    organizerName?: string | null;
    contactEmail?: string | null;
    contactPhone?: string | null;
    maxRegistrations?: number | null;
    registrationCount?: number | null;
    registrationStart?: Date | null;
    registrationEnd?: Date | null;
  };
  tickets: {
    quantity: number;
    soldCount?: number | null;
    isActive?: boolean | null;
  }[];
  fields: {
    key: string;
    type: string;
    required: boolean;
    options?: string[];
  }[];
  landingPage: {
    sections?: {
      type: string;
      visible?: boolean;
      data?: {
        content?: string;
        organizerName?: string;
        email?: string;
        phone?: string;
        linkUrl?: string;
      };
    }[];
  } | null;
  now?: Date;
};

function getIstIsoDate(date: Date) {
  return date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function isValidHttpUrl(value: string | null | undefined) {
  if (!value?.trim()) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

type IssueAdder = (
  step: EventSection,
  stepLabel: string,
  message: string,
) => void;

function parseValidDate(value: Date | null | undefined) {
  return value instanceof Date && !Number.isNaN(value.getTime()) ? value : null;
}

function checkDetailsReadiness(
  event: ReadinessInput["event"],
  now: Date,
  add: IssueAdder,
) {
  if ((event.name?.trim().length ?? 0) < 3) {
    add("details", "Details", "Enter an event name (at least 3 characters).");
  }
  if ((event.category?.trim().length ?? 0) < 2) {
    add("details", "Details", "Choose an event category.");
  }
  if ((event.description?.trim().length ?? 0) < 10) {
    add(
      "details",
      "Details",
      "Add an event description (at least 10 characters).",
    );
  }
  if (event.mode === "ONLINE" && !isValidHttpUrl(event.meetingLink)) {
    add(
      "details",
      "Details",
      "Add a valid online meeting link for this online event.",
    );
  }

  const eventDate = parseValidDate(event.date);
  const startTime = event.startTime?.trim() ?? "";
  const endTime = event.endTime?.trim() ?? "";
  if (!eventDate || !startTime || !endTime || endTime <= startTime) {
    add(
      "details",
      "Details",
      "Set a valid event date, start time, and end time.",
    );
    return null;
  }

  const parsedStartInstant = new Date(
    `${getIstIsoDate(eventDate)}T${startTime}:00+05:30`,
  );
  if (
    Number.isNaN(parsedStartInstant.getTime()) ||
    parsedStartInstant.getTime() <= now.getTime()
  ) {
    add(
      "details",
      "Details",
      "Event date and start time must be in the future.",
    );
    return null;
  }
  return parsedStartInstant;
}

function checkRegistrationWindowReadiness(
  event: ReadinessInput["event"],
  eventStartInstant: Date | null,
  now: Date,
  add: IssueAdder,
) {
  const registrationStart = parseValidDate(event.registrationStart);
  const registrationEnd = parseValidDate(event.registrationEnd);

  if (!registrationStart) {
    add("media", "Media", "Set the registration opening date and time.");
  } else if (
    eventStartInstant &&
    registrationStart.getTime() >= eventStartInstant.getTime()
  ) {
    add("media", "Media", "Registration must open before the event starts.");
  }

  if (!registrationEnd) {
    add("media", "Media", "Set the registration closing date and time.");
  } else if (registrationEnd.getTime() <= now.getTime()) {
    add(
      "media",
      "Media",
      "Registration close date and time must be in the future.",
    );
  } else if (
    eventStartInstant &&
    registrationEnd.getTime() > eventStartInstant.getTime()
  ) {
    add("media", "Media", "Registration must close before the event starts.");
  }

  if (
    registrationStart &&
    registrationEnd &&
    registrationStart.getTime() >= registrationEnd.getTime()
  ) {
    add(
      "media",
      "Media",
      "Registration close time must be after registration open time.",
    );
  }
}

function checkTicketsAndCapacityReadiness(
  event: ReadinessInput["event"],
  tickets: ReadinessInput["tickets"],
  add: IssueAdder,
) {
  const activeTickets = tickets.filter(
    (ticket) => ticket.isActive !== false && ticket.quantity >= 1,
  );
  if (activeTickets.length === 0) {
    add(
      "tickets",
      "Tickets",
      "Add or enable at least one active ticket category.",
    );
  } else if (
    !activeTickets.some((ticket) => ticket.quantity > (ticket.soldCount ?? 0))
  ) {
    add(
      "tickets",
      "Tickets",
      "Increase ticket quantity on at least one active ticket category.",
    );
  }

  if (tickets.some((ticket) => ticket.quantity < (ticket.soldCount ?? 0))) {
    add(
      "tickets",
      "Tickets",
      "Ticket category quantity cannot be lower than tickets already sold.",
    );
  }

  const activeTicketCapacity = activeTickets.reduce(
    (sum, ticket) => sum + ticket.quantity,
    0,
  );
  const maxRegistrations = event.maxRegistrations;
  if (
    maxRegistrations === undefined ||
    maxRegistrations === null ||
    !Number.isInteger(maxRegistrations) ||
    maxRegistrations < 1
  ) {
    add("media", "Media", "Set a positive maximum registrations limit.");
    return;
  }

  if ((event.registrationCount ?? 0) >= maxRegistrations) {
    add(
      "media",
      "Media",
      "Increase maximum registrations above current registrations.",
    );
  }
  if (activeTicketCapacity > maxRegistrations) {
    add(
      "tickets",
      "Tickets",
      "Total active ticket capacity cannot exceed maximum registrations.",
    );
  }
}

function checkFormReadiness(fields: ReadinessInput["fields"], add: IssueAdder) {
  const fieldMap = new Map(fields.map((field) => [field.key, field]));
  const hasMandatoryBaseFields = (["name", "email", "phone"] as const).every(
    (key) => fieldMap.get(key)?.required === true,
  );
  if (fields.length < 3 || !hasMandatoryBaseFields) {
    add(
      "form",
      "Registration form",
      "Required attendee fields (name, email, phone) must stay enabled.",
    );
  }
  const hasEmptyOptionField = fields.some(
    (field) =>
      ["select", "radio", "checkbox"].includes(field.type) &&
      (field.options?.length ?? 0) === 0,
  );
  if (hasEmptyOptionField) {
    add(
      "form",
      "Registration form",
      "Add at least one option to every choice field.",
    );
  }
}

function checkLandingPageReadiness(
  event: ReadinessInput["event"],
  landingPage: ReadinessInput["landingPage"],
  add: IssueAdder,
) {
  const sections = landingPage?.sections ?? [];
  if (!sections.some((section) => section.visible !== false)) {
    add(
      "builder",
      "Landing page",
      "Keep at least one visible section on the landing page.",
    );
  }

  const contactSection = sections.find((section) => section.type === "contact");
  const hasOrganizerName = Boolean(
    contactSection?.data?.organizerName?.trim() || event.organizerName?.trim(),
  );
  const hasContactInfo = Boolean(
    contactSection?.data?.email?.trim() ||
    contactSection?.data?.phone?.trim() ||
    event.contactEmail?.trim() ||
    event.contactPhone?.trim(),
  );
  if (!hasOrganizerName) {
    add(
      "builder",
      "Landing page",
      "Add an organizer name in the Organizer & contact section.",
    );
  }
  if (!hasContactInfo) {
    add(
      "builder",
      "Landing page",
      "Add a contact email or phone in the Organizer & contact section.",
    );
  }

  if (event.mode === "OFFLINE") {
    const venueSection = sections.find((section) => section.type === "venue");
    const hasVenue = Boolean(
      venueSection?.data?.content?.trim() || event.venue?.trim(),
    );
    if (!hasVenue) {
      add(
        "builder",
        "Landing page",
        "Add venue details in the Venue details section for this in-person event.",
      );
    }
    if (!venueSection?.data?.linkUrl?.trim()) {
      add(
        "builder",
        "Landing page",
        "Add a map or directions URL in the Venue details section for this in-person event.",
      );
    }
  }
}

export function evaluateEventPublishReadiness({
  event,
  tickets,
  fields,
  landingPage,
  now = new Date(),
}: ReadinessInput): {
  ready: boolean;
  missing: PublishChecklistIssue[];
} {
  const missing: PublishChecklistIssue[] = [];
  const add: IssueAdder = (step, stepLabel, message) => {
    missing.push({ step, stepLabel, message });
  };

  const eventStartInstant = checkDetailsReadiness(event, now, add);
  checkRegistrationWindowReadiness(event, eventStartInstant, now, add);
  checkTicketsAndCapacityReadiness(event, tickets, add);
  checkFormReadiness(fields, add);
  checkLandingPageReadiness(event, landingPage, add);

  return { ready: missing.length === 0, missing };
}

export async function getOwnedEventPublishReadiness(
  eventId: string,
  organizationId: string,
) {
  const event = await EventModel.findOne({
    _id: eventId,
    organizationId,
  }).lean();
  if (!event) return null;

  const [tickets, fields, landingPage] = await Promise.all([
    TicketCategoryModel.find({ eventId: event._id })
      .select("quantity soldCount isActive")
      .lean(),
    FormFieldModel.find({ eventId: event._id })
      .select("key type required options")
      .lean(),
    LandingPageModel.findOne({ eventId: event._id }).lean(),
  ]);

  return {
    event,
    ...evaluateEventPublishReadiness({
      event,
      tickets,
      fields,
      landingPage,
    }),
  };
}

"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { cacheTags } from "@/server/cache-tags";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { routes } from "@/lib/routes";
import { formatDate, formatTime } from "@/lib/utils";
import {
  createRegistrationSchema,
  getRegistrationFormValues,
  isRegistrationFile,
  maxRegistrationUploadSize,
} from "@/lib/validations/registration-form";
import { collectFieldErrors } from "@/lib/validations/errors";
import { EventModel } from "@/models/event";
import { OrganizationModel } from "@/models/organization";
import { RegistrationModel } from "@/models/registration";
import { acceptsRegistrations, publicEventStatuses } from "@/lib/event-status";
import {
  sendRegistrationConfirmationEmail,
  type ConfirmationEmailStatus,
} from "@/lib/email";
import { getRegistrationFields } from "@/server/queries/registration-forms";
import {
  CloudinaryNotConfiguredError,
  deleteRegistrationFile,
  hasValidRegistrationFileSignature,
  uploadRegistrationFile,
  type RegistrationFileReference,
} from "@/server/uploads/registration-files";
import {
  createMongoRegistrationReservationAdapter,
  createRegistrationCode,
  RegistrationReservationError,
  reserveRegistration,
} from "@/server/services/registration-reservation";
import { createRegistrationFieldSnapshots } from "@/server/services/registration-form-history";
import { checkRateLimit, getClientIp } from "@/server/rate-limit";

export type RegistrationActionState = {
  error: string;
  fieldErrors?: Record<string, string>;
};

const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** Identifies MongoDB duplicate-key errors so registration conflicts can be reported safely. */
function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

/** Deletes uploaded files that are no longer needed after a failed registration. */
async function cleanupUploadedFiles(files: RegistrationFileReference[]) {
  const results = await Promise.allSettled(
    files.map((uploaded) => deleteRegistrationFile(uploaded)),
  );
  if (results.some((result) => result.status === "rejected")) {
    console.error("Registration file cleanup was incomplete");
  }
}

/** Uploads file answers in field order and collects the submitted answers. */
async function uploadRegistrationAnswers(
  fields: Awaited<ReturnType<typeof getRegistrationFields>>,
  values: z.output<ReturnType<typeof createRegistrationSchema>>,
  eventId: string,
): Promise<
  | {
      answers: Record<string, unknown>;
      uploadedFiles: RegistrationFileReference[];
    }
  | { error: string }
> {
  const answers: Record<string, unknown> = {};
  const uploadedFiles: RegistrationFileReference[] = [];

  try {
    let answerSequence = Promise.resolve();
    for (const field of fields) {
      answerSequence = answerSequence.then(async () => {
        if (["name", "email", "phone"].includes(field.key)) return;

        const value = values[field.key];
        if (field.type === "file") {
          if (!isRegistrationFile(value)) return;
          const uploaded = await uploadRegistrationFile(
            value,
            eventId,
            field.key,
          );
          uploadedFiles.push(uploaded);
          answers[field.key] = uploaded;
          return;
        }
        if (value !== undefined) answers[field.key] = value;
      });
    }
    await answerSequence;
    return { answers, uploadedFiles };
  } catch (error) {
    await cleanupUploadedFiles(uploadedFiles);
    if (error instanceof CloudinaryNotConfiguredError) {
      return { error: "File uploads are not configured on the server." };
    }
    console.error("Registration file upload failed");
    return { error: "File upload failed. Please try again." };
  }
}

type ConfirmationEmailContext = {
  event: Awaited<ReturnType<typeof reserveRegistration>>["event"];
  ticket: Awaited<ReturnType<typeof reserveRegistration>>["ticket"];
  registrationCode: string;
  slug: string;
  email: string;
  name: string;
  phone: string;
};

/** Sends the ticket email and records delivery failures as a status value. */
async function getConfirmationEmailStatus({
  event,
  ticket,
  registrationCode,
  slug,
  email,
  name,
  phone,
}: ConfirmationEmailContext): Promise<ConfirmationEmailStatus> {
  try {
    const organization = event.organizationId
      ? await OrganizationModel.findById(event.organizationId)
          .select("name")
          .lean()
      : null;
    const authUrl = getServerEnv().AUTH_URL;
    const ticketUrl = authUrl
      ? new URL(
          routes.public.registrationSuccess(slug, registrationCode),
          authUrl,
        ).toString()
      : undefined;
    const result = await sendRegistrationConfirmationEmail({
      email: email.toLowerCase(),
      name,
      participantPhone: phone,
      eventName: event.name,
      eventCategory: event.category,
      eventDate: formatDate(event.date),
      startTime: formatTime(event.startTime),
      endTime: formatTime(event.endTime),
      eventMode: event.mode,
      ticketName: ticket.name,
      registrationCode,
      venue: event.venue,
      meetingLink: event.meetingLink,
      organizationName: organization?.name,
      organizerName: event.organizerName,
      contactEmail: event.contactEmail,
      contactPhone: event.contactPhone,
      ticketUrl,
    });
    if (result.status === "FAILED") {
      console.error("Registration confirmation email failed", result.error);
    }
    return result.status;
  } catch (error) {
    console.error(
      "Registration confirmation email failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return "FAILED";
  }
}

/** Maps a reservation error code to the message shown to registrants. */
function getReservationErrorMessage(error: RegistrationReservationError) {
  switch (error.code) {
    case "EVENT_UNAVAILABLE":
      return "This event is no longer available for registration";
    case "REGISTRATION_CLOSED":
      return "Registration is closed";
    case "REGISTRATION_NOT_OPEN":
      return "Registration has not opened yet";
    case "DUPLICATE_EMAIL":
      return "This email is already registered for the event";
    case "TICKET_UNAVAILABLE":
      return "This ticket category is sold out or unavailable";
    case "EVENT_FULL":
      return "All event seats are full";
  }
}

/** Returns the first validation issue with its field label when available. */
function getIssueMessage(
  error: z.ZodError,
  fields: Awaited<ReturnType<typeof getRegistrationFields>>,
) {
  const issue = error.issues[0];
  if (!issue) return "Please check your details";
  const key = String(issue.path[0] ?? "");
  const field = fields.find((candidate) => candidate.key === key);
  return field ? `${field.label}: ${issue.message}` : issue.message;
}

/** Validates registration input, availability, and rate limits before file work. */
async function validateRegistrationSubmission(
  slug: string,
  formData: FormData,
) {
  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return {
      success: false as const,
      error: "This event is not available for registration",
    };
  }

  const ip = getClientIp(await headers());
  const ipLimit = await checkRateLimit({
    scope: "event-register-ip",
    identity: `${ip}:${parsedSlug.data}`,
    limit: 12,
    windowSeconds: 60 * 60,
  });
  if (!ipLimit.allowed) {
    return {
      success: false as const,
      error: "Too many registration attempts. Try again later.",
    };
  }

  await connectDB();
  const event = await EventModel.findOne({
    slug: parsedSlug.data,
    status: { $in: publicEventStatuses },
  });
  if (!event) {
    return {
      success: false as const,
      error: "This event is not available for registration",
    };
  }
  if (!acceptsRegistrations(event.status)) {
    return { success: false as const, error: "Registration is closed" };
  }

  const fields = await getRegistrationFields(String(event._id));
  const formValues = getRegistrationFormValues(formData, fields);
  const parsed = createRegistrationSchema(fields).safeParse(formValues);
  if (!parsed.success) {
    return {
      success: false as const,
      error: getIssueMessage(parsed.error, fields),
      fieldErrors: collectFieldErrors(parsed.error.issues),
    };
  }

  let totalUploadSize = 0;
  let fileValidationError: string | undefined;
  let fileValidationFieldKey: string | undefined;
  let fileValidationSequence = Promise.resolve();
  for (const field of fields) {
    fileValidationSequence = fileValidationSequence.then(async () => {
      if (fileValidationError) return;
      const value = parsed.data[field.key];
      if (field.type !== "file" || !isRegistrationFile(value)) return;

      totalUploadSize += value.size;
      if (totalUploadSize > maxRegistrationUploadSize) {
        fileValidationError = "Uploaded files must total 5 MB or less";
        fileValidationFieldKey = field.key;
        return;
      }
      if (!(await hasValidRegistrationFileSignature(value))) {
        fileValidationError = `${field.label}: The file contents do not match its type`;
        fileValidationFieldKey = field.key;
      }
    });
  }
  await fileValidationSequence;
  if (fileValidationError) {
    return {
      success: false as const,
      error: fileValidationError,
      fieldErrors: fileValidationFieldKey
        ? { [fileValidationFieldKey]: fileValidationError }
        : undefined,
    };
  }

  const name = parsed.data.name;
  const email = parsed.data.email;
  const phone = parsed.data.phone;
  const ticketCategoryId = parsed.data.ticketCategoryId;
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof phone !== "string" ||
    typeof ticketCategoryId !== "string"
  ) {
    return {
      success: false as const,
      error: "Please check your registration details",
    };
  }

  const emailLimit = await checkRateLimit({
    scope: "event-register-email",
    identity: `${ip}:${parsedSlug.data}:${email}`,
    limit: 5,
    windowSeconds: 60 * 60,
  });
  if (!emailLimit.allowed) {
    return {
      success: false as const,
      error: "Too many registration attempts. Try again later.",
    };
  }

  return {
    success: true as const,
    slug: parsedSlug.data,
    ip,
    event,
    fields,
    data: parsed.data,
    name,
    email,
    phone,
    ticketCategoryId,
  };
}

/** Validates and creates a participant registration, then returns its action state. */
export async function registerParticipant(
  slug: string,
  _previousState: RegistrationActionState,
  formData: FormData,
): Promise<RegistrationActionState> {
  const validation = await validateRegistrationSubmission(slug, formData);
  if (!validation.success) {
    return {
      error: validation.error,
      ...(validation.fieldErrors
        ? { fieldErrors: validation.fieldErrors }
        : {}),
    };
  }
  const {
    slug: validatedSlug,
    event,
    fields,
    data,
    name,
    email,
    phone,
    ticketCategoryId,
  } = validation;

  const uploadResult = await uploadRegistrationAnswers(
    fields,
    data,
    String(event._id),
  );
  if ("error" in uploadResult) return { error: uploadResult.error };
  const { answers, uploadedFiles } = uploadResult;

  let reservation: Awaited<ReturnType<typeof reserveRegistration>>;
  try {
    reservation = await reserveRegistration(
      createMongoRegistrationReservationAdapter(),
      {
        slug: validatedSlug,
        ticketId: ticketCategoryId,
        registrationCode: createRegistrationCode(),
        name,
        email: email.toLowerCase(),
        phone,
        answers,
        formFieldSnapshots: createRegistrationFieldSnapshots(fields),
      },
    );
  } catch (error) {
    await cleanupUploadedFiles(uploadedFiles);
    if (error instanceof RegistrationReservationError) {
      return { error: getReservationErrorMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return { error: "This email is already registered for the event" };
    }
    console.error(
      "Participant registration could not be saved:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return { error: "Registration failed. Please try again." };
  }

  const { event: reservedEvent, ticket, registration } = reservation;
  const registrationCode = registration.registrationCode;

  const confirmationEmailStatus = await getConfirmationEmailStatus({
    event: reservedEvent,
    ticket,
    registrationCode,
    slug: validatedSlug,
    email,
    name,
    phone,
  });

  try {
    const updateResult = await RegistrationModel.updateOne(
      { _id: registration.id },
      { $set: { confirmationEmailStatus } },
    );
    if (!updateResult.matchedCount) {
      console.error("Registration confirmation email status was not saved");
    }
  } catch (error) {
    console.error(
      "Registration confirmation email status was not saved",
      error,
    );
  }

  updateTag(cacheTags.orgDashboard(String(reservedEvent.organizationId)));
  updateTag(cacheTags.eventOverview(String(reservedEvent.id)));
  updateTag(cacheTags.adminSummary);

  redirect(routes.public.registrationSuccess(validatedSlug, registrationCode));
}

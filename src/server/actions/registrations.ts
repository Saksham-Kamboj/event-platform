"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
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
  type UploadedRegistrationFile,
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
async function cleanupUploadedFiles(files: UploadedRegistrationFile[]) {
  const results = await Promise.allSettled(
    files.map((uploaded) => deleteRegistrationFile(uploaded)),
  );
  if (results.some((result) => result.status === "rejected")) {
    console.error("Registration file cleanup was incomplete");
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

/** Validates and creates a participant registration, then returns its action state. */
export async function registerParticipant(
  slug: string,
  _previousState: RegistrationActionState,
  formData: FormData,
): Promise<RegistrationActionState> {
  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return { error: "This event is not available for registration" };
  }

  const ip = getClientIp(await headers());
  const ipLimit = await checkRateLimit({
    scope: "event-register-ip",
    identity: `${ip}:${parsedSlug.data}`,
    limit: 12,
    windowSeconds: 60 * 60,
  });
  if (!ipLimit.allowed) {
    return { error: "Too many registration attempts. Try again later." };
  }

  await connectDB();
  const event = await EventModel.findOne({
    slug: parsedSlug.data,
    status: { $in: publicEventStatuses },
  });
  if (!event) {
    return { error: "This event is not available for registration" };
  }
  if (!acceptsRegistrations(event.status)) {
    return { error: "Registration is closed" };
  }

  const fields = await getRegistrationFields(String(event._id));
  const formValues = getRegistrationFormValues(formData, fields);
  const parsed = createRegistrationSchema(fields).safeParse(formValues);
  if (!parsed.success) {
    return { error: getIssueMessage(parsed.error, fields) };
  }

  let totalUploadSize = 0;
  for (const field of fields) {
    const value = parsed.data[field.key];
    if (field.type !== "file" || !isRegistrationFile(value)) continue;

    totalUploadSize += value.size;
    if (totalUploadSize > maxRegistrationUploadSize) {
      return { error: "Uploaded files must total 5 MB or less" };
    }
    if (!(await hasValidRegistrationFileSignature(value))) {
      return {
        error: `${field.label}: The file contents do not match its type`,
      };
    }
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
    return { error: "Please check your registration details" };
  }

  const emailLimit = await checkRateLimit({
    scope: "event-register-email",
    identity: `${ip}:${parsedSlug.data}:${email}`,
    limit: 5,
    windowSeconds: 60 * 60,
  });
  if (!emailLimit.allowed) {
    return { error: "Too many registration attempts. Try again later." };
  }

  const answers: Record<string, unknown> = {};
  const uploadedFiles: UploadedRegistrationFile[] = [];
  try {
    for (const field of fields) {
      if (["name", "email", "phone"].includes(field.key)) continue;

      const value = parsed.data[field.key];
      if (field.type === "file") {
        if (isRegistrationFile(value)) {
          const uploaded = await uploadRegistrationFile(
            value,
            String(event._id),
            field.key,
          );
          uploadedFiles.push(uploaded);
          answers[field.key] = uploaded;
        }
      } else if (value !== undefined) {
        answers[field.key] = value;
      }
    }
  } catch (error) {
    await cleanupUploadedFiles(uploadedFiles);
    if (error instanceof CloudinaryNotConfiguredError) {
      return { error: "File uploads are not configured on the server." };
    }
    if (uploadedFiles.length > 0) {
      console.error("Registration file upload failed");
      return { error: "File upload failed. Please try again." };
    }
    console.error("Registration file upload failed");
    return { error: "File upload failed. Please try again." };
  }

  let reservation: Awaited<ReturnType<typeof reserveRegistration>>;
  try {
    reservation = await reserveRegistration(
      createMongoRegistrationReservationAdapter(),
      {
        slug: parsedSlug.data,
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

  let confirmationEmailStatus: ConfirmationEmailStatus;
  try {
    const organization = reservedEvent.organizationId
      ? await OrganizationModel.findById(reservedEvent.organizationId)
          .select("name")
          .lean()
      : null;
    const authUrl = getServerEnv().AUTH_URL;
    const ticketUrl = authUrl
      ? new URL(
          routes.public.registrationSuccess(parsedSlug.data, registrationCode),
          authUrl,
        ).toString()
      : undefined;

    const emailResult = await sendRegistrationConfirmationEmail({
      email: email.toLowerCase(),
      name,
      participantPhone: phone,
      eventName: reservedEvent.name,
      eventCategory: reservedEvent.category,
      eventDate: formatDate(reservedEvent.date),
      startTime: formatTime(reservedEvent.startTime),
      endTime: formatTime(reservedEvent.endTime),
      eventMode: reservedEvent.mode,
      ticketName: ticket.name,
      registrationCode,
      venue: reservedEvent.venue,
      meetingLink: reservedEvent.meetingLink,
      organizationName: organization?.name,
      organizerName: reservedEvent.organizerName,
      contactEmail: reservedEvent.contactEmail,
      contactPhone: reservedEvent.contactPhone,
      ticketUrl,
    });
    confirmationEmailStatus = emailResult.status;
    if (emailResult.status === "FAILED") {
      console.error(
        "Registration confirmation email failed",
        emailResult.error,
      );
    }
  } catch (error) {
    confirmationEmailStatus = "FAILED";
    console.error(
      "Registration confirmation email failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
  }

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

  redirect(
    routes.public.registrationSuccess(parsedSlug.data, registrationCode),
  );
}

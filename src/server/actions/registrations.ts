"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { routes } from "@/lib/routes";
import {
  createRegistrationSchema,
  getRegistrationFormValues,
  isRegistrationFile,
  maxRegistrationUploadSize,
} from "@/lib/validations/registration-form";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
import { TicketCategoryModel } from "@/models/ticket-category";
import {
  sendRegistrationConfirmationEmail,
  type ConfirmationEmailStatus,
} from "@/lib/registration-email";
import { getRegistrationFields } from "@/server/queries/registration-forms";
import {
  CloudinaryNotConfiguredError,
  deleteRegistrationFile,
  hasValidRegistrationFileSignature,
  uploadRegistrationFile,
  type UploadedRegistrationFile,
} from "@/server/uploads/registration-files";

export type RegistrationActionState = {
  error: string;
};

const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

function makeCode() {
  return `GT${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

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

export async function registerParticipant(
  slug: string,
  _previousState: RegistrationActionState,
  formData: FormData,
): Promise<RegistrationActionState> {
  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return { error: "This event is not available for registration" };
  }

  await connectDB();
  const event = await EventModel.findOne({
    slug: parsedSlug.data,
    status: { $in: ["PUBLISHED", "CLOSED"] },
  });
  if (!event) {
    return { error: "This event is not available for registration" };
  }
  if (event.status === "CLOSED") {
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

  if (event.registrationStart && event.registrationStart > new Date()) {
    return { error: "Registration has not opened yet" };
  }
  if (event.registrationEnd && event.registrationEnd < new Date()) {
    return { error: "Registration is closed" };
  }
  if (
    await RegistrationModel.exists({
      eventId: event._id,
      email: email.toLowerCase(),
    })
  ) {
    return { error: "This email is already registered for the event" };
  }

  const ticket = await TicketCategoryModel.findOneAndUpdate(
    {
      _id: ticketCategoryId,
      eventId: event._id,
      $expr: { $lt: [{ $ifNull: ["$soldCount", 0] }, "$quantity"] },
    },
    { $inc: { soldCount: 1 } },
    { returnDocument: "after" },
  );
  if (!ticket) {
    return { error: "This ticket category is sold out" };
  }

  const reservedEvent = await EventModel.findOneAndUpdate(
    {
      _id: event._id,
      status: "PUBLISHED",
      $expr: {
        $or: [
          {
            $eq: [{ $ifNull: ["$maxRegistrations", null] }, null],
          },
          {
            $lt: [{ $ifNull: ["$registrationCount", 0] }, "$maxRegistrations"],
          },
        ],
      },
    },
    { $inc: { registrationCount: 1 } },
    { returnDocument: "after" },
  );
  if (!reservedEvent) {
    await TicketCategoryModel.updateOne(
      { _id: ticket._id },
      { $inc: { soldCount: -1 } },
    );
    const latestEvent = await EventModel.findById(event._id)
      .select("status")
      .lean();
    if (latestEvent?.status === "CLOSED") {
      return { error: "Registration is closed" };
    }
    if (latestEvent?.status !== "PUBLISHED") {
      return { error: "This event is no longer available for registration" };
    }
    return { error: "All event seats are full" };
  }

  const answers: Record<string, unknown> = {};
  const uploadedFiles: UploadedRegistrationFile[] = [];
  let uploadFailed = false;
  let registrationCode: string;
  let registrationId: string;
  try {
    for (const field of fields) {
      if (["name", "email", "phone"].includes(field.key)) continue;

      const value = parsed.data[field.key];
      if (field.type === "file") {
        if (isRegistrationFile(value)) {
          let uploaded: UploadedRegistrationFile;
          try {
            uploaded = await uploadRegistrationFile(
              value,
              String(event._id),
              field.key,
            );
          } catch (error) {
            uploadFailed = true;
            throw error;
          }
          uploadedFiles.push(uploaded);
          answers[field.key] = uploaded.secureUrl;
        }
      } else if (value !== undefined) {
        answers[field.key] = value;
      }
    }

    const registration = await RegistrationModel.create({
      eventId: event._id,
      ticketCategoryId: ticket._id,
      registrationCode: makeCode(),
      name,
      email: email.toLowerCase(),
      phone,
      answers,
    });
    registrationCode = registration.registrationCode;
    registrationId = String(registration._id);
  } catch (error) {
    await Promise.all([
      TicketCategoryModel.updateOne(
        { _id: ticket._id },
        { $inc: { soldCount: -1 } },
      ),
      EventModel.updateOne(
        { _id: event._id },
        { $inc: { registrationCount: -1 } },
      ),
    ]);

    const cleanupResults = await Promise.allSettled(
      uploadedFiles.map((uploaded) => deleteRegistrationFile(uploaded)),
    );
    if (cleanupResults.some((result) => result.status === "rejected")) {
      console.error("Registration file cleanup failed");
    }

    if (isDuplicateKeyError(error)) {
      return {
        error: "This email is already registered for the event",
      };
    }
    if (error instanceof CloudinaryNotConfiguredError) {
      return { error: "File uploads are not configured on the server." };
    }
    if (uploadFailed) {
      console.error("Registration file upload failed");
      return { error: "File upload failed. Please try again." };
    }
    console.error("Participant registration could not be saved");
    return { error: "Registration failed. Please try again." };
  }

  let confirmationEmailStatus: ConfirmationEmailStatus;
  try {
    const emailResult = await sendRegistrationConfirmationEmail({
      email: email.toLowerCase(),
      name,
      eventName: event.name,
      eventDate: event.date.toISOString().slice(0, 10),
      startTime: event.startTime,
      ticketName: ticket.name,
      registrationCode,
      venue: event.venue,
      meetingLink: event.meetingLink,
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
    console.error("Registration confirmation email failed", error);
  }

  try {
    const updateResult = await RegistrationModel.updateOne(
      { _id: registrationId },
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

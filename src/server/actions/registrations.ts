"use server";

import { z } from "zod";
import { connectDB } from "@/lib/db";
import { EventModel } from "@/models/event";
import { TicketCategoryModel } from "@/models/ticket-category";
import { RegistrationModel } from "@/models/registration";
import { FormFieldModel } from "@/models/form-field";
import { redirect } from "next/navigation";

const baseSchema = z.object({
  name: z.string().min(2),
  email: z.email(),
  phone: z.string().min(7),
  ticketCategoryId: z.string().min(1),
});

function makeCode() {
  return `GT${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

export async function registerParticipant(slug: string, input: unknown) {
  await connectDB();
  const event = await EventModel.findOne({ slug, status: "PUBLISHED" });
  if (!event)
    return {
      ok: false as const,
      error: "This event is not available for registration",
    };
  const parsed = baseSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Please check your details",
    };
  if (event.registrationStart && event.registrationStart > new Date())
    return { ok: false as const, error: "Registration has not opened yet" };
  if (event.registrationEnd && event.registrationEnd < new Date())
    return { ok: false as const, error: "Registration is closed" };
  if (
    await RegistrationModel.exists({
      eventId: event._id,
      email: parsed.data.email,
    })
  )
    return {
      ok: false as const,
      error: "This email is already registered for the event",
    };
  const ticket = await TicketCategoryModel.findOneAndUpdate(
    {
      _id: parsed.data.ticketCategoryId,
      eventId: event._id,
      $expr: { $lt: ["$soldCount", "$quantity"] },
    },
    { $inc: { soldCount: 1 } },
    { new: true },
  );
  if (!ticket)
    return { ok: false as const, error: "This ticket category is sold out" };
  const reservedEvent =
    event.maxRegistrations === undefined || event.maxRegistrations === null
      ? event
      : await EventModel.findOneAndUpdate(
          {
            _id: event._id,
            $expr: { $lt: ["$registrationCount", "$maxRegistrations"] },
          },
          { $inc: { registrationCount: 1 } },
          { new: true },
        );
  if (!reservedEvent) {
    await TicketCategoryModel.updateOne(
      { _id: ticket._id },
      { $inc: { soldCount: -1 } },
    );
    return { ok: false as const, error: "All event seats are full" };
  }
  try {
    const fields = await FormFieldModel.find({ eventId: event._id }).lean();
    const answers: Record<string, unknown> = {};
    for (const field of fields) {
      if (field.key in (input as Record<string, unknown>))
        answers[field.key] = (input as Record<string, unknown>)[field.key];
      if (field.required && !answers[field.key])
        throw new Error(`${field.label} is required`);
    }
    const record = await RegistrationModel.create({
      eventId: event._id,
      ticketCategoryId: ticket._id,
      registrationCode: makeCode(),
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      answers,
    });
    return { ok: true as const, data: { code: record.registrationCode } };
  } catch (error) {
    await Promise.all([
      TicketCategoryModel.updateOne(
        { _id: ticket._id },
        { $inc: { soldCount: -1 } },
      ),
      ...(event.maxRegistrations !== undefined &&
      event.maxRegistrations !== null
        ? [
            EventModel.updateOne(
              { _id: event._id },
              { $inc: { registrationCount: -1 } },
            ),
          ]
        : []),
    ]);
    if (error instanceof Error && error.message.includes("duplicate"))
      return {
        ok: false as const,
        error: "This email is already registered for the event",
      };
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Registration failed",
    };
  }
}

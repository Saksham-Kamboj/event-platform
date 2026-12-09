import { Resend } from "resend";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";

const emailConfigSchema = z.object({
  apiKey: z.string().trim().min(1),
  from: z.string().trim().min(1),
});

export type ConfirmationEmailStatus = "SENT" | "FAILED" | "NOT_CONFIGURED";

export async function sendPasswordResetEmail({
  email,
  name,
  resetUrl,
}: {
  email: string;
  name: string;
  resetUrl: string;
}) {
  const environment = getServerEnv();
  if (!environment.RESEND_API_KEY || !environment.EMAIL_FROM) {
    throw new Error("Password reset email is not configured");
  }

  const config = emailConfigSchema.safeParse({
    apiKey: environment.RESEND_API_KEY,
    from: environment.EMAIL_FROM,
  });
  if (!config.success) throw new Error("Email sender configuration is invalid");

  const resend = new Resend(config.data.apiKey);
  const result = await resend.emails.send({
    from: config.data.from,
    to: email,
    subject: "Reset your Gatherly password",
    text: [
      `Hi ${name},`,
      "",
      "We received a request to reset your Gatherly password.",
      `Use this link within 30 minutes: ${resetUrl}`,
      "If you did not request this, you can ignore this email.",
    ].join("\n"),
  });
  if (result.error) throw new Error("Password reset email delivery failed");
}

export async function sendRegistrationConfirmationEmail({
  email,
  name,
  eventName,
  eventDate,
  startTime,
  ticketName,
  registrationCode,
  venue,
  meetingLink,
}: {
  email: string;
  name: string;
  eventName: string;
  eventDate: string;
  startTime: string;
  ticketName: string;
  registrationCode: string;
  venue?: string;
  meetingLink?: string;
}) {
  const environment = getServerEnv();
  if (!environment.RESEND_API_KEY) {
    return { status: "NOT_CONFIGURED" as const };
  }

  const config = emailConfigSchema.safeParse({
    apiKey: environment.RESEND_API_KEY,
    from: environment.EMAIL_FROM,
  });
  if (!config.success) {
    return {
      status: "FAILED" as const,
      error: "Email sender configuration is invalid",
    };
  }

  const resend = new Resend(config.data.apiKey);
  const location = meetingLink || venue;
  const lines = [
    `Hi ${name},`,
    "",
    `Your registration for ${eventName} is confirmed.`,
    `Date: ${eventDate}`,
    `Start time: ${startTime}`,
    `Ticket: ${ticketName}`,
    ...(location ? [`Location: ${location}`] : []),
    `Registration ID: ${registrationCode}`,
    "",
    "Keep this registration ID for event check-in.",
  ];
  const result = await resend.emails.send({
    from: config.data.from,
    to: email,
    subject: `Registration confirmed: ${eventName}`,
    text: lines.join("\n"),
  });

  if (result.error) {
    return { status: "FAILED" as const, error: result.error.message };
  }

  return { status: "SENT" as const };
}

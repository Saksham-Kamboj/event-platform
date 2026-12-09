import { createTransport } from "nodemailer";
import { getServerEnv } from "@/lib/env";

export type ConfirmationEmailStatus = "SENT" | "FAILED" | "NOT_CONFIGURED";

function createSmtpTransport() {
  const environment = getServerEnv();
  if (!environment.SMTP_HOST || !environment.EMAIL_FROM) return null;

  const port = environment.SMTP_PORT ?? 587;
  const transport = createTransport({
    host: environment.SMTP_HOST,
    port,
    secure: environment.SMTP_SECURE ?? port === 465,
    ...(environment.SMTP_USER && environment.SMTP_PASSWORD
      ? {
          auth: {
            user: environment.SMTP_USER,
            pass: environment.SMTP_PASSWORD,
          },
        }
      : {}),
  });
  return { from: environment.EMAIL_FROM, transport };
}

export async function sendPasswordResetEmail({
  email,
  name,
  resetUrl,
}: {
  email: string;
  name: string;
  resetUrl: string;
}) {
  const mailer = createSmtpTransport();
  if (!mailer) throw new Error("SMTP email is not configured");

  try {
    await mailer.transport.sendMail({
      from: mailer.from,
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
  } catch {
    throw new Error("Password reset email delivery failed");
  }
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
  const mailer = createSmtpTransport();
  if (!mailer) return { status: "NOT_CONFIGURED" as const };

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

  try {
    await mailer.transport.sendMail({
      from: mailer.from,
      to: email,
      subject: `Registration confirmed: ${eventName}`,
      text: lines.join("\n"),
    });
    return { status: "SENT" as const };
  } catch {
    return { status: "FAILED" as const, error: "SMTP delivery failed" };
  }
}

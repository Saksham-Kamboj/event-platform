import { createTransport } from "nodemailer";
import QRCode from "qrcode";
import { getServerEnv } from "@/lib/env";

/** Includes optional display items only when their source value is present. */
function includeWhen<T>(condition: unknown, values: T[]): T[] {
  return condition ? values : [];
}

/** Converts or formats html for its consumer. */
function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Wraps email content in the shared branded HTML layout. */
function renderEmailShell({
  eyebrow,
  eyebrowColor,
  title,
  intro,
  detailRows,
  extraHtml = "",
  ctaLabel,
  ctaUrl,
  ctaColor = "#4f46e5",
}: {
  eyebrow: string;
  eyebrowColor: string;
  title: string;
  intro: string;
  detailRows: [string, string][];
  extraHtml?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  ctaColor?: string;
}) {
  const htmlRows = detailRows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#64748b;font-size:13px;white-space:nowrap;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:6px 0;color:#0f172a;font-size:13px;font-weight:600;word-break:break-word;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#0f172a;background:#f8fafc;">
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:24px;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${eyebrowColor};">${escapeHtml(eyebrow)}</p>
        <h1 style="margin:0 0 8px;font-size:20px;color:#0f172a;">${escapeHtml(title)}</h1>
        <p style="margin:0 0 18px;font-size:14px;color:#475569;">${escapeHtml(intro)}</p>
        <table style="width:100%;border-collapse:collapse;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;margin-bottom:18px;">${htmlRows}</table>
        ${extraHtml}
        ${
          ctaUrl && ctaLabel
            ? `<p style="text-align:center;margin:16px 0 0;"><a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:${ctaColor};color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 18px;border-radius:6px;">${escapeHtml(ctaLabel)}</a></p>`
            : ""
        }
      </div>
    </div>
  `.trim();
}

export type ConfirmationEmailStatus = "SENT" | "FAILED" | "NOT_CONFIGURED";

/** Creates the smtp transport record or value required by this feature. */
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

/** Sends the password reset email message to its recipient. */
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

/** Sends the registration confirmation email message to its recipient. */
export async function sendRegistrationConfirmationEmail({
  email,
  name,
  participantPhone,
  eventName,
  eventCategory,
  eventDate,
  startTime,
  endTime,
  eventMode,
  ticketName,
  registrationCode,
  venue,
  meetingLink,
  organizationName,
  organizerName,
  contactEmail,
  contactPhone,
  ticketUrl,
}: {
  email: string;
  name: string;
  participantPhone?: string;
  eventName: string;
  eventCategory?: string;
  eventDate: string;
  startTime: string;
  endTime?: string;
  eventMode?: "ONLINE" | "OFFLINE";
  ticketName: string;
  registrationCode: string;
  venue?: string;
  meetingLink?: string;
  organizationName?: string;
  organizerName?: string;
  contactEmail?: string;
  contactPhone?: string;
  ticketUrl?: string;
}) {
  const mailer = createSmtpTransport();
  if (!mailer) return { status: "NOT_CONFIGURED" as const };

  const location = meetingLink || venue;
  const timeRange = endTime
    ? `${startTime} – ${endTime} IST`
    : `${startTime} IST`;
  const hostedBy =
    organizationName && organizerName && organizationName !== organizerName
      ? `${organizationName} (${organizerName})`
      : organizationName || organizerName;
  let modeLabel: string | undefined;
  if (eventMode === "ONLINE") modeLabel = "Online";
  else if (eventMode === "OFFLINE") modeLabel = "In person";

  const lines = [
    `Hi ${name},`,
    "",
    `Your registration for ${eventName} is confirmed.`,
    "",
    "--- Ticket & Attendee ---",
    `Registration ID: ${registrationCode}`,
    `Ticket category: ${ticketName}`,
    `Attendee: ${name}`,
    `Email: ${email}`,
    ...includeWhen(participantPhone, [`Phone: ${participantPhone}`]),
    "",
    "--- Event Details ---",
    `Event: ${eventName}`,
    ...includeWhen(eventCategory, [`Category: ${eventCategory}`]),
    `Date: ${eventDate}`,
    `Time: ${timeRange}`,
    ...includeWhen(modeLabel, [`Mode: ${modeLabel}`]),
    ...includeWhen(location, [`Location: ${location}`]),
    ...includeWhen(hostedBy, [`Organized by: ${hostedBy}`]),
    ...includeWhen(contactEmail, [`Organizer email: ${contactEmail}`]),
    ...includeWhen(contactPhone, [`Organizer phone: ${contactPhone}`]),
    ...includeWhen(ticketUrl, ["", `View & print ticket: ${ticketUrl}`]),
    "",
    "Keep this registration ID (and attached QR ticket) for event check-in.",
  ];

  const qrBuffer = await QRCode.toBuffer(registrationCode, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 220,
  }).catch(() => null);

  const detailRows: [string, string][] = [
    ["Registration ID", registrationCode],
    ["Ticket", ticketName],
    ["Attendee", name],
    ["Email", email],
    ...includeWhen(participantPhone, [
      ["Phone", participantPhone] as [string, string],
    ]),
    ["Event", eventName],
    ...includeWhen(eventCategory, [
      ["Category", eventCategory] as [string, string],
    ]),
    ["Date", eventDate],
    ["Time", timeRange],
    ...includeWhen(modeLabel, [["Mode", modeLabel] as [string, string]]),
    ...includeWhen(location, [["Location", location] as [string, string]]),
    ...includeWhen(hostedBy, [["Organized by", hostedBy] as [string, string]]),
    ...includeWhen(contactEmail, [
      ["Organizer email", contactEmail] as [string, string],
    ]),
    ...includeWhen(contactPhone, [
      ["Organizer phone", contactPhone] as [string, string],
    ]),
  ];

  const html = renderEmailShell({
    eyebrow: "Gatherly Ticket Pass",
    eyebrowColor: "#4f46e5",
    title: eventName,
    intro: `Hi ${name}, your spot is confirmed. Keep this pass for event check-in.`,
    detailRows,
    extraHtml: qrBuffer
      ? `<div style="text-align:center;margin:16px 0;">
           <img src="cid:ticket-qr" alt="QR ticket ${escapeHtml(registrationCode)}" width="160" height="160" style="display:inline-block;border:1px solid #e2e8f0;border-radius:6px;padding:6px;background:#ffffff;" />
           <p style="margin:6px 0 0;font-size:12px;color:#64748b;">Scan this QR code at check-in</p>
         </div>`
      : "",
    ctaLabel: "View & print full ticket",
    ctaUrl: ticketUrl,
  });

  try {
    await mailer.transport.sendMail({
      from: mailer.from,
      to: email,
      subject: `Registration confirmed: ${eventName}`,
      text: lines.join("\n"),
      html,
      ...(qrBuffer
        ? {
            attachments: [
              {
                filename: `ticket-${registrationCode}.png`,
                content: qrBuffer,
                cid: "ticket-qr",
                contentType: "image/png",
              },
            ],
          }
        : {}),
    });
    return { status: "SENT" as const };
  } catch {
    return { status: "FAILED" as const, error: "SMTP delivery failed" };
  }
}

/** Sends the event cancellation email message to its recipient. */
export async function sendEventCancellationEmail({
  email,
  name,
  eventName,
  eventDate,
  startTime,
  registrationCode,
  organizerName,
  contactEmail,
  ticketUrl,
}: {
  email: string;
  name: string;
  eventName: string;
  eventDate: string;
  startTime: string;
  registrationCode: string;
  organizerName?: string;
  contactEmail?: string;
  ticketUrl?: string;
}) {
  const mailer = createSmtpTransport();
  if (!mailer) return { status: "NOT_CONFIGURED" as const };

  const lines = [
    `Hi ${name},`,
    "",
    `We are writing to let you know that ${eventName} (scheduled on ${eventDate} at ${startTime} IST) has been cancelled.`,
    `Registration ID: ${registrationCode}`,
    ...(organizerName ? [`Organizer: ${organizerName}`] : []),
    ...(contactEmail ? [`Contact email: ${contactEmail}`] : []),
    ...(ticketUrl ? ["", `View ticket status: ${ticketUrl}`] : []),
    "",
    "No further action is required from your side.",
  ];

  const detailRows: [string, string][] = [
    ["Event", eventName],
    ["Scheduled date", eventDate],
    ["Start time", `${startTime} IST`],
    ["Registration ID", registrationCode],
    ...(organizerName
      ? [["Organizer", organizerName] as [string, string]]
      : []),
    ...(contactEmail
      ? [["Contact email", contactEmail] as [string, string]]
      : []),
  ];

  const html = renderEmailShell({
    eyebrow: "Event Cancelled",
    eyebrowColor: "#dc2626",
    title: eventName,
    intro: `Hi ${name}, this event has been cancelled by the organizer.`,
    detailRows,
    ctaLabel: "View ticket status",
    ctaUrl: ticketUrl,
    ctaColor: "#0f172a",
  });

  try {
    await mailer.transport.sendMail({
      from: mailer.from,
      to: email,
      subject: `Event cancelled: ${eventName}`,
      text: lines.join("\n"),
      html,
    });
    return { status: "SENT" as const };
  } catch {
    return { status: "FAILED" as const, error: "SMTP delivery failed" };
  }
}

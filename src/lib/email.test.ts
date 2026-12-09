import assert from "node:assert/strict";
import { before, mock, test } from "node:test";

const state: {
  environment: Record<string, unknown>;
  options: Record<string, unknown> | null;
  messages: Record<string, unknown>[];
  failSend: boolean;
} = {
  environment: {},
  options: null,
  messages: [],
  failSend: false,
};

mock.module("@/lib/env", {
  exports: { getServerEnv: () => state.environment },
});
mock.module("nodemailer", {
  exports: {
    createTransport(options: Record<string, unknown>) {
      state.options = options;
      return {
        async sendMail(message: Record<string, unknown>) {
          if (state.failSend) throw new Error("SMTP credentials must not leak");
          state.messages.push(message);
        },
      };
    },
  },
});

let email: typeof import("@/lib/email");

before(async () => {
  email = await import("@/lib/email");
});

function resetState() {
  state.environment = {
    SMTP_HOST: "smtp.example.test",
    SMTP_PORT: 587,
    SMTP_SECURE: false,
    SMTP_USER: "mailer",
    SMTP_PASSWORD: "secret",
    EMAIL_FROM: "Gatherly <events@example.test>",
  };
  state.options = null;
  state.messages = [];
  state.failSend = false;
}

test("password reset uses configured Nodemailer SMTP and sends the reset link", async () => {
  resetState();
  await email.sendPasswordResetEmail({
    email: "user@example.test",
    name: "User",
    resetUrl: "https://gatherly.test/reset-password?token=abc",
  });

  assert.deepEqual(state.options, {
    host: "smtp.example.test",
    port: 587,
    secure: false,
    auth: { user: "mailer", pass: "secret" },
  });
  assert.equal(state.messages[0]?.to, "user@example.test");
  assert.match(String(state.messages[0]?.text), /reset-password\?token=abc/);
});

test("registration confirmation reports delivery status through SMTP", async () => {
  resetState();
  const result = await email.sendRegistrationConfirmationEmail({
    email: "attendee@example.test",
    name: "Attendee",
    participantPhone: "+91 9876543210",
    eventName: "Gatherly Summit",
    eventCategory: "Technology",
    eventDate: "18-02-27",
    startTime: "10:00 AM",
    endTime: "04:00 PM",
    eventMode: "OFFLINE",
    venue: "Gatherly Hall",
    organizationName: "Gatherly Org",
    organizerName: "Saksham",
    contactEmail: "team@gatherly.test",
    contactPhone: "+91 9999999999",
    ticketName: "General Admission",
    registrationCode: "GTH-1234",
    ticketUrl: "https://gatherly.test/event/summit/success/GTH-1234",
  });

  assert.deepEqual(result, { status: "SENT" });
  const message = state.messages[0];
  assert.match(String(message?.text), /GTH-1234/);
  assert.match(String(message?.text), /Gatherly Org/);
  assert.match(String(message?.text), /18-02-27/);
  assert.match(String(message?.text), /10:00 AM – 04:00 PM IST/);
  assert.match(String(message?.html), /cid:ticket-qr/);
  assert.ok(
    Array.isArray(message?.attachments) && message.attachments.length === 1,
  );
});

test("registration email keeps the SMTP failure detail out of the result", async () => {
  resetState();
  state.failSend = true;
  const result = await email.sendRegistrationConfirmationEmail({
    email: "attendee@example.test",
    name: "Attendee",
    eventName: "Gatherly Summit",
    eventDate: "2027-02-18",
    startTime: "10:00",
    ticketName: "General Admission",
    registrationCode: "GTH-1234",
  });

  assert.deepEqual(result, { status: "FAILED", error: "SMTP delivery failed" });
});

test("registration email remains optional when SMTP is not configured", async () => {
  resetState();
  state.environment = {};
  const result = await email.sendRegistrationConfirmationEmail({
    email: "attendee@example.test",
    name: "Attendee",
    eventName: "Gatherly Summit",
    eventDate: "2027-02-18",
    startTime: "10:00",
    ticketName: "General Admission",
    registrationCode: "GTH-1234",
  });

  assert.deepEqual(result, { status: "NOT_CONFIGURED" });
});

test("event cancellation email sends details through SMTP and handles failures safely", async () => {
  resetState();
  const sent = await email.sendEventCancellationEmail({
    email: "attendee@example.test",
    name: "Attendee",
    eventName: "Gatherly Summit",
    eventDate: "18-02-27",
    startTime: "10:00 AM",
    registrationCode: "GTH-1234",
    organizerName: "Gatherly Org",
    contactEmail: "team@gatherly.test",
    ticketUrl: "https://gatherly.test/event/summit/success/GTH-1234",
  });

  assert.deepEqual(sent, { status: "SENT" });
  assert.equal(state.messages[0]?.subject, "Event cancelled: Gatherly Summit");
  assert.match(String(state.messages[0]?.text), /18-02-27/);
  assert.match(String(state.messages[0]?.text), /10:00 AM IST/);
  assert.match(String(state.messages[0]?.text), /GTH-1234/);
  assert.match(String(state.messages[0]?.html), /Event Cancelled/);

  state.failSend = true;
  const failed = await email.sendEventCancellationEmail({
    email: "attendee@example.test",
    name: "Attendee",
    eventName: "Gatherly Summit",
    eventDate: "18-02-27",
    startTime: "10:00 AM",
    registrationCode: "GTH-1234",
  });
  assert.deepEqual(failed, { status: "FAILED", error: "SMTP delivery failed" });
});

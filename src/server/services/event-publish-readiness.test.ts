import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateEventPublishReadiness } from "@/server/services/event-publish-readiness";

const baseInput = {
  event: {
    name: "Rangotsav 2027",
    category: "Arts & Culture",
    description: "An annual music and arts showcase for creators.",
    date: new Date("2027-02-06T00:00:00+05:30"),
    startTime: "10:00",
    endTime: "16:00",
    mode: "OFFLINE" as const,
    maxRegistrations: 200,
    registrationStart: new Date("2026-12-01T09:00:00+05:30"),
    registrationEnd: new Date("2027-02-05T23:59:00+05:30"),
  },
  tickets: [{ quantity: 100, soldCount: 0, isActive: true }],
  fields: [
    { key: "name", type: "text", required: true },
    { key: "email", type: "email", required: true },
    { key: "phone", type: "phone", required: true },
  ],
  landingPage: {
    sections: [
      {
        type: "contact",
        visible: true,
        data: {
          organizerName: "Gatherly Team",
          email: "team@gatherly.test",
          phone: "",
        },
      },
      {
        type: "venue",
        visible: true,
        data: {
          content: "The Gatherly Hall, Bengaluru",
          linkUrl: "https://maps.google.com/?q=The+Gatherly+Hall+Bengaluru",
        },
      },
    ],
  },
  now: new Date("2026-12-10T10:00:00+05:30"),
};

test("evaluateEventPublishReadiness passes when all mandatory steps and fields are complete", () => {
  const result = evaluateEventPublishReadiness(baseInput);
  assert.equal(result.ready, true);
  assert.deepEqual(result.missing, []);
});

test("evaluateEventPublishReadiness blocks offline publish without organizer contact or venue", () => {
  const result = evaluateEventPublishReadiness({
    ...baseInput,
    landingPage: {
      sections: [
        { type: "contact", visible: true, data: {} },
        { type: "venue", visible: true, data: { content: "" } },
      ],
    },
  });

  assert.equal(result.ready, false);
  assert.equal(result.missing.length, 4);
  assert.ok(result.missing.every((item) => item.step === "builder"));
});

test("evaluateEventPublishReadiness blocks online event without meeting link and past dates or archived tickets", () => {
  const result = evaluateEventPublishReadiness({
    ...baseInput,
    event: {
      ...baseInput.event,
      mode: "ONLINE",
      meetingLink: "",
      date: new Date("2026-10-10T00:00:00+05:30"),
    },
    tickets: [{ quantity: 50, soldCount: 0, isActive: false }],
  });

  assert.equal(result.ready, false);
  assert.ok(
    result.missing.some(
      (item) => item.step === "details" && /future/i.test(item.message),
    ),
  );
  assert.ok(
    result.missing.some(
      (item) => item.step === "details" && /meeting link/i.test(item.message),
    ),
  );
  assert.ok(result.missing.some((item) => item.step === "tickets"));
});

test("evaluateEventPublishReadiness blocks publish when capacity or registration window is missing", () => {
  const result = evaluateEventPublishReadiness({
    ...baseInput,
    event: {
      ...baseInput.event,
      maxRegistrations: undefined,
      registrationStart: undefined,
      registrationEnd: undefined,
    },
  });

  assert.equal(result.ready, false);
  const mediaIssues = result.missing.filter((item) => item.step === "media");
  assert.equal(mediaIssues.length, 3);
});

test("evaluateEventPublishReadiness blocks publish when active ticket capacity exceeds maxRegistrations or falls below soldCount", () => {
  const overCapacity = evaluateEventPublishReadiness({
    ...baseInput,
    tickets: [
      { quantity: 120, soldCount: 0, isActive: true },
      { quantity: 100, soldCount: 0, isActive: true },
    ],
  });
  assert.equal(overCapacity.ready, false);
  assert.ok(
    overCapacity.missing.some(
      (item) => item.step === "tickets" && /exceed/i.test(item.message),
    ),
  );

  const belowSold = evaluateEventPublishReadiness({
    ...baseInput,
    tickets: [{ quantity: 5, soldCount: 6, isActive: true }],
  });
  assert.equal(belowSold.ready, false);
  assert.ok(
    belowSold.missing.some(
      (item) => item.step === "tickets" && /already sold/i.test(item.message),
    ),
  );
});

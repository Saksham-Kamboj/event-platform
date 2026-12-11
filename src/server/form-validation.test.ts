import assert from "node:assert/strict";
import { before, mock, test } from "node:test";
import { collectFieldErrors } from "@/lib/validations/errors";
import {
  loginSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  registerSchema,
} from "@/lib/validations/auth";
import { profileSchema } from "@/lib/validations/profile";
import { eventMediaSchema, eventSchema } from "@/lib/validations/event";
import { ticketCategoryInputSchema } from "@/lib/validations/ticket-category";
import {
  createLandingPageSaveSchema,
  landingPageSchema,
} from "@/lib/validations/landing-page";
import { createDefaultLandingSection } from "@/lib/landing-page-defaults";
import {
  createRegistrationSchema,
  defaultRegistrationFields,
  registrationFieldsSchema,
} from "@/lib/validations/registration-form";

const VALID_EVENT_ID = "507f1f77bcf86cd799439011";
const VALID_ORG_ID = "507f1f77bcf86cd799439012";

const dbWrites = {
  count: 0,
  setupProgressUpdates: 0,
};

let currentLandingEventMode: "ONLINE" | "OFFLINE" = "OFFLINE";

mock.module("@/auth", {
  exports: {
    auth: async () => ({
      user: { role: "ORG", orgId: VALID_ORG_ID },
    }),
  },
});

mock.module("@/lib/db", {
  exports: {
    connectDB: async () => undefined,
  },
});

mock.module("next/cache", {
  exports: {
    revalidatePath: () => undefined,
  },
});

mock.module("next/headers", {
  exports: {
    headers: async () => new Headers(),
  },
});

mock.module("@/server/rate-limit", {
  exports: {
    checkRateLimit: async () => ({ allowed: true, remaining: 10, resetAt: 0 }),
    getClientIp: () => "127.0.0.1",
  },
});

mock.module("@/server/services/event-review", {
  exports: {
    beginEventSetupChange: async () => {
      dbWrites.count += 1;
      return true;
    },
    finishEventSetupChange: async (
      _eventId: string,
      _orgId: string,
      step?: string,
    ) => {
      if (step) dbWrites.setupProgressUpdates += 1;
    },
    isEventReviewCurrent: () => false,
  },
});

mock.module("@/server/services/event-setup-progress-cache", {
  exports: {
    revalidateEventSetupProgress: () => undefined,
  },
});

mock.module("@/models/organization", {
  exports: {
    OrganizationModel: {
      exists: async () => false,
      create: async () => {
        dbWrites.count += 1;
        return { id: VALID_ORG_ID };
      },
      findOneAndUpdate: () => ({
        select: () => ({
          lean: async () => {
            dbWrites.count += 1;
            return { _id: VALID_ORG_ID };
          },
        }),
      }),
    },
  },
});

mock.module("@/models/event", {
  exports: {
    EventModel: {
      exists: async () => false,
      findOne: () => {
        const doc = {
          _id: VALID_EVENT_ID,
          slug: "test-event",
          status: "PUBLISHED",
          mode: currentLandingEventMode,
          registrationCount: 0,
        };
        const query = {
          select: () => query,
          lean: async () => doc,
          then: (
            onFulfilled?: (value: typeof doc) => unknown,
            onRejected?: (reason: unknown) => unknown,
          ) => Promise.resolve(doc).then(onFulfilled, onRejected),
        };
        return query;
      },
      findOneAndUpdate: () => {
        dbWrites.count += 1;
        dbWrites.setupProgressUpdates += 1;
        return {
          select: () => ({
            lean: async () => ({ slug: "test-event" }),
          }),
        };
      },
      updateOne: async () => {
        dbWrites.count += 1;
        return { matchedCount: 1 };
      },
    },
  },
});

mock.module("@/models/ticket-category", {
  exports: {
    TicketCategoryModel: {
      find: () => ({
        select: () => ({
          lean: async () => [],
        }),
      }),
      create: async () => {
        dbWrites.count += 1;
        return { _id: VALID_EVENT_ID, name: "VIP", quantity: 10 };
      },
    },
  },
});

mock.module("@/models/form-field", {
  exports: {
    FormFieldModel: {
      bulkWrite: async () => {
        dbWrites.count += 1;
      },
      deleteMany: async () => {
        dbWrites.count += 1;
      },
    },
  },
});

mock.module("@/models/landing-page", {
  exports: {
    LandingPageModel: {
      findOneAndUpdate: async () => {
        dbWrites.count += 1;
        return {};
      },
    },
  },
});

mock.module("@/models/registration", {
  exports: {
    RegistrationModel: {
      countDocuments: async () => 0,
    },
  },
});

mock.module("@/server/queries/registration-forms", {
  exports: {
    getRegistrationFields: async () => defaultRegistrationFields,
  },
});

let authActions: typeof import("@/server/actions/auth");
let passwordResetActions: typeof import("@/server/actions/password-reset");
let profileActions: typeof import("@/server/actions/profile");
let eventActions: typeof import("@/server/actions/events");
let ticketActions: typeof import("@/server/actions/ticket-categories");
let registrationFormActions: typeof import("@/server/actions/registration-forms");
let landingPageActions: typeof import("@/server/actions/landing-pages");
let registrationActions: typeof import("@/server/actions/registrations");

before(async () => {
  [
    authActions,
    passwordResetActions,
    profileActions,
    eventActions,
    ticketActions,
    registrationFormActions,
    landingPageActions,
    registrationActions,
  ] = await Promise.all([
    import("@/server/actions/auth"),
    import("@/server/actions/password-reset"),
    import("@/server/actions/profile"),
    import("@/server/actions/events"),
    import("@/server/actions/ticket-categories"),
    import("@/server/actions/registration-forms"),
    import("@/server/actions/landing-pages"),
    import("@/server/actions/registrations"),
  ]);
});

test("auth, profile, and ticket schemas reject blank required fields and allow optional fields", () => {
  const invalidLogin = loginSchema.safeParse({ email: " ", password: "" });
  assert.equal(invalidLogin.success, false);
  if (!invalidLogin.success) {
    const errors = collectFieldErrors(invalidLogin.error.issues);
    assert.ok(errors.email);
    assert.ok(errors.password);
  }

  const invalidRegister = registerSchema.safeParse({
    organizationName: "   ",
    email: "not-an-email",
    phone: "123",
    password: "short",
  });
  assert.equal(invalidRegister.success, false);
  if (!invalidRegister.success) {
    const errors = collectFieldErrors(invalidRegister.error.issues);
    assert.ok(errors.organizationName);
    assert.ok(errors.email);
    assert.ok(errors.phone);
    assert.ok(errors.password);
  }

  const validRegisterWithoutOptionals = registerSchema.safeParse({
    organizationName: "Gatherly Events",
    email: "team@gatherly.test",
    phone: "+91 98765 43210",
    password: "password123",
  });
  assert.equal(validRegisterWithoutOptionals.success, true);

  const invalidProfile = profileSchema.safeParse({
    name: " ",
    email: "",
    phone: " ",
    removeLogo: false,
  });
  assert.equal(invalidProfile.success, false);
  if (!invalidProfile.success) {
    const errors = collectFieldErrors(invalidProfile.error.issues);
    assert.ok(errors.name);
    assert.ok(errors.email);
    assert.ok(errors.phone);
  }

  const invalidTicket = ticketCategoryInputSchema.safeParse({
    name: "  ",
    description: "",
    quantity: "",
  });
  assert.equal(invalidTicket.success, false);
  if (!invalidTicket.success) {
    const errors = collectFieldErrors(invalidTicket.error.issues);
    assert.ok(errors.name);
    assert.equal(errors.quantity, "Enter a ticket quantity");
  }

  const validTicketWithoutOptional = ticketCategoryInputSchema.safeParse({
    name: "General",
    description: "",
    quantity: "50",
  });
  assert.equal(validTicketWithoutOptional.success, true);

  assert.equal(
    passwordResetRequestSchema.safeParse({ email: "" }).success,
    false,
  );
  assert.equal(
    passwordResetSchema.safeParse({
      token: "a".repeat(64),
      password: "password123",
      confirmPassword: "different",
    }).success,
    false,
  );
});

test("landing page save schema enforces required contact and offline venue fields", () => {
  const blankPage = {
    template: "classic" as const,
    theme: { primary: "#4f46e5", font: "Geist" as const },
    headline: "",
    subheading: "",
    sections: [
      createDefaultLandingSection("contact"),
      createDefaultLandingSection("about"),
      createDefaultLandingSection("venue"),
    ],
  };

  const invalidOffline =
    createLandingPageSaveSchema("OFFLINE").safeParse(blankPage);
  assert.equal(invalidOffline.success, false);
  if (!invalidOffline.success) {
    const errors = collectFieldErrors(invalidOffline.error.issues, {
      fullPath: true,
      fallbackKey: "sections",
    });
    assert.ok(errors["sections.0.data.organizerName"]);
    assert.ok(errors["sections.0.data.email"]);
    assert.ok(errors["sections.0.data.phone"]);
    assert.ok(errors["sections.2.data.content"]);
    assert.ok(errors["sections.2.data.linkUrl"]);
  }

  const onlineWithEmailOnly = {
    ...blankPage,
    sections: [
      {
        ...blankPage.sections[0],
        data: {
          ...blankPage.sections[0].data,
          organizerName: "Gatherly Team",
          email: "team@gatherly.test",
          phone: "",
        },
      },
      blankPage.sections[1],
    ],
  };
  assert.equal(
    createLandingPageSaveSchema("ONLINE").safeParse(onlineWithEmailOnly)
      .success,
    true,
  );
  assert.equal(landingPageSchema.safeParse(blankPage).success, true);
});

test("registration schema rejects missing required fields with clear messages while leaving optional fields optional", () => {
  const fields = [
    ...defaultRegistrationFields,
    {
      key: "custom_role",
      label: "Role",
      type: "radio" as const,
      required: true,
      options: ["Student", "Speaker"],
      validation: {},
      order: 3,
    },
    {
      key: "custom_age",
      label: "Age",
      type: "number" as const,
      required: true,
      options: [],
      validation: {},
      order: 4,
    },
    {
      key: "custom_notes",
      label: "Notes",
      type: "text" as const,
      required: false,
      options: [],
      validation: {},
      order: 5,
    },
  ];

  const schema = createRegistrationSchema(fields);
  const invalid = schema.safeParse({
    ticketCategoryId: "",
    name: "",
    email: "",
    phone: "",
    custom_role: null,
    custom_age: "",
    custom_notes: "",
  });
  assert.equal(invalid.success, false);
  if (!invalid.success) {
    const errors = collectFieldErrors(invalid.error.issues);
    assert.equal(errors.ticketCategoryId, "Choose a ticket");
    assert.equal(errors.name, "This field is required");
    assert.equal(errors.email, "Enter an email address");
    assert.equal(errors.phone, "Enter a phone number");
    assert.equal(errors.custom_role, "Choose an option");
    assert.equal(errors.custom_age, "Enter a number");
    assert.equal(errors.custom_notes, undefined);
  }

  const valid = schema.safeParse({
    ticketCategoryId: VALID_EVENT_ID,
    name: "Aarav Sharma",
    email: "aarav@example.com",
    phone: "+91 9811111111",
    custom_role: "Student",
    custom_age: "21",
    custom_notes: "",
  });
  assert.equal(valid.success, true);
});

test("server actions reject invalid submissions before any database write or setup progress update", async () => {
  dbWrites.count = 0;
  dbWrites.setupProgressUpdates = 0;

  const regOrgForm = new FormData();
  regOrgForm.set("organizationName", "");
  regOrgForm.set("email", "bad");
  regOrgForm.set("phone", "");
  regOrgForm.set("password", "short");
  const regOrgResult = await authActions.registerOrganization(regOrgForm);
  assert.equal(regOrgResult.ok, false);
  assert.ok(
    "fieldErrors" in regOrgResult && regOrgResult.fieldErrors?.organizationName,
  );

  const resetReqForm = new FormData();
  resetReqForm.set("email", "invalid");
  const resetReqResult =
    await passwordResetActions.requestPasswordReset(resetReqForm);
  assert.equal(resetReqResult.ok, false);
  assert.ok(
    "fieldErrors" in resetReqResult && resetReqResult.fieldErrors?.email,
  );

  const resetForm = new FormData();
  resetForm.set("token", "a".repeat(64));
  resetForm.set("password", "short");
  resetForm.set("confirmPassword", "");
  const resetResult = await passwordResetActions.resetPassword(resetForm);
  assert.equal(resetResult.ok, false);
  assert.ok("fieldErrors" in resetResult && resetResult.fieldErrors?.password);
  assert.ok(
    "fieldErrors" in resetResult && resetResult.fieldErrors?.confirmPassword,
  );

  const profileForm = new FormData();
  profileForm.set("name", "");
  profileForm.set("email", "bad");
  profileForm.set("phone", "");
  const profileResult = await profileActions.updateAccountProfile(profileForm);
  assert.equal(profileResult.ok, false);
  assert.ok("fieldErrors" in profileResult && profileResult.fieldErrors?.name);

  const createEventResult = await eventActions.createEvent({
    name: "",
    description: "",
    category: "",
    date: "",
    startTime: "",
    endTime: "",
    mode: "ONLINE",
    meetingLink: "",
  });
  assert.equal(createEventResult.ok, false);
  assert.ok(
    "fieldErrors" in createEventResult && createEventResult.fieldErrors?.name,
  );

  const updateEventResult = await eventActions.updateEvent(
    VALID_EVENT_ID,
    {
      name: "",
      description: "",
      category: "",
      date: "",
      startTime: "",
      endTime: "",
      mode: "ONLINE",
      meetingLink: "",
    },
    "details",
  );
  assert.equal(updateEventResult.ok, false);
  assert.ok(
    "fieldErrors" in updateEventResult && updateEventResult.fieldErrors?.name,
  );

  const ticketResult = await ticketActions.saveTicketCategory(
    VALID_EVENT_ID,
    null,
    {
      name: "",
      quantity: "",
    },
  );
  assert.equal(ticketResult.ok, false);
  assert.ok("fieldErrors" in ticketResult && ticketResult.fieldErrors?.name);
  assert.ok(
    "fieldErrors" in ticketResult && ticketResult.fieldErrors?.quantity,
  );

  const formBuilderResult = await registrationFormActions.saveRegistrationForm(
    VALID_EVENT_ID,
    [
      ...defaultRegistrationFields,
      {
        key: "custom_choice",
        label: "",
        type: "select",
        required: true,
        options: [],
        validation: {},
        order: 3,
      },
    ],
  );
  assert.equal(formBuilderResult.ok, false);
  assert.ok(
    "fieldErrors" in formBuilderResult &&
      formBuilderResult.fieldErrors?.["3.label"],
  );
  assert.ok(
    "fieldErrors" in formBuilderResult &&
      formBuilderResult.fieldErrors?.["3.options"],
  );

  currentLandingEventMode = "OFFLINE";
  const landingResult = await landingPageActions.saveLandingPage(
    VALID_EVENT_ID,
    {
      template: "classic",
      theme: { primary: "#4f46e5", font: "Geist" },
      headline: "",
      subheading: "",
      sections: [
        createDefaultLandingSection("contact"),
        createDefaultLandingSection("venue"),
      ],
    },
  );
  assert.equal(landingResult.ok, false);
  assert.ok(
    "fieldErrors" in landingResult &&
      landingResult.fieldErrors?.["sections.0.data.organizerName"],
  );
  assert.ok(
    "fieldErrors" in landingResult &&
      landingResult.fieldErrors?.["sections.1.data.content"],
  );

  const publicRegForm = new FormData();
  publicRegForm.set("ticketCategoryId", "");
  publicRegForm.set("name", "");
  publicRegForm.set("email", "");
  publicRegForm.set("phone", "");
  const publicRegResult = await registrationActions.registerParticipant(
    "test-event",
    { error: "" },
    publicRegForm,
  );
  assert.ok(publicRegResult.error);
  assert.ok(publicRegResult.fieldErrors?.ticketCategoryId);
  assert.ok(publicRegResult.fieldErrors?.name);
  assert.ok(publicRegResult.fieldErrors?.email);
  assert.ok(publicRegResult.fieldErrors?.phone);

  assert.equal(
    registrationFieldsSchema.safeParse(defaultRegistrationFields).success,
    true,
  );
  assert.equal(
    eventSchema.safeParse({
      name: "Future Tech Conf",
      description: "A full day event for engineers.",
      category: "Technology",
      date: "06-02-2027",
      startTime: "09:00 AM",
      endTime: "05:00 PM",
      mode: "OFFLINE",
    }).success,
    true,
  );

  assert.equal(dbWrites.count, 0);
  assert.equal(dbWrites.setupProgressUpdates, 0);
});

test("eventMediaSchema requires positive integer maxRegistrations and valid IST registration window", () => {
  const baseDetails = {
    name: "Future Tech Conf",
    description: "A full day event for engineers.",
    category: "Technology",
    date: "06-02-2027",
    startTime: "09:00 AM",
    endTime: "05:00 PM",
    mode: "OFFLINE" as const,
  };

  const missingAll = eventMediaSchema.safeParse({
    ...baseDetails,
    maxRegistrations: "",
    registrationStart: "",
    registrationEnd: "",
  });
  assert.equal(missingAll.success, false);
  if (!missingAll.success) {
    const errors = collectFieldErrors(missingAll.error.issues);
    assert.ok(errors.maxRegistrations);
    assert.ok(errors.registrationStart);
    assert.ok(errors.registrationEnd);
  }

  for (const badMax of ["0", "-5", "12.5", "abc"]) {
    const invalidMax = eventMediaSchema.safeParse({
      ...baseDetails,
      maxRegistrations: badMax,
      registrationStart: "01-01-2027 09:00 AM",
      registrationEnd: "05-02-2027 09:00 PM",
    });
    assert.equal(invalidMax.success, false);
  }

  const incompleteDateTime = eventMediaSchema.safeParse({
    ...baseDetails,
    maxRegistrations: "100",
    registrationStart: "incomplete",
    registrationEnd: "05-02-2027 09:00 PM",
  });
  assert.equal(incompleteDateTime.success, false);

  const closeBeforeOpen = eventMediaSchema.safeParse({
    ...baseDetails,
    maxRegistrations: "100",
    registrationStart: "05-02-2027 09:00 PM",
    registrationEnd: "05-02-2027 09:00 AM",
  });
  assert.equal(closeBeforeOpen.success, false);
  if (!closeBeforeOpen.success) {
    const errors = collectFieldErrors(closeBeforeOpen.error.issues);
    assert.ok(errors.registrationEnd);
  }

  const valid = eventMediaSchema.safeParse({
    ...baseDetails,
    maxRegistrations: "250",
    registrationStart: "01-01-2027 09:00 AM",
    registrationEnd: "05-02-2027 09:00 PM",
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.maxRegistrations, 250);
    assert.equal(valid.data.registrationStart, "2027-01-01T09:00");
    assert.equal(valid.data.registrationEnd, "2027-02-05T21:00");
  }
});

test("updateEvent media step rejects missing or invalid capacity and window before any DB write", async () => {
  dbWrites.count = 0;
  dbWrites.setupProgressUpdates = 0;

  const result = await eventActions.updateEvent(
    VALID_EVENT_ID,
    {
      name: "Future Tech Conf",
      description: "A full day event for engineers.",
      category: "Technology",
      date: "06-02-2027",
      startTime: "09:00 AM",
      endTime: "05:00 PM",
      mode: "OFFLINE",
      maxRegistrations: "",
      registrationStart: "",
      registrationEnd: "",
    },
    "media",
  );

  assert.equal(result.ok, false);
  assert.ok("fieldErrors" in result && result.fieldErrors?.maxRegistrations);
  assert.ok("fieldErrors" in result && result.fieldErrors?.registrationStart);
  assert.ok("fieldErrors" in result && result.fieldErrors?.registrationEnd);
  assert.equal(dbWrites.count, 0);
  assert.equal(dbWrites.setupProgressUpdates, 0);
});

test("landing page rejects blank and whitespace-only section headings in schema and server action", async () => {
  dbWrites.count = 0;
  dbWrites.setupProgressUpdates = 0;
  currentLandingEventMode = "ONLINE";

  const contact = createDefaultLandingSection("contact");
  contact.data.organizerName = "Gatherly Team";
  contact.data.email = "team@gatherly.test";

  const about = createDefaultLandingSection("about");
  about.data.title = "   ";

  const pageWithBlankHeading = {
    template: "classic" as const,
    theme: { primary: "#4f46e5", font: "Geist" as const },
    headline: "",
    subheading: "",
    sections: [contact, about],
  };

  const schemaResult =
    createLandingPageSaveSchema("ONLINE").safeParse(pageWithBlankHeading);
  assert.equal(schemaResult.success, false);
  if (!schemaResult.success) {
    const errors = collectFieldErrors(schemaResult.error.issues, {
      fullPath: true,
      fallbackKey: "sections",
    });
    assert.equal(errors["sections.1.data.title"], "Enter a section heading");
  }

  const actionResult = await landingPageActions.saveLandingPage(
    VALID_EVENT_ID,
    pageWithBlankHeading,
  );
  assert.equal(actionResult.ok, false);
  assert.ok(
    "fieldErrors" in actionResult &&
      actionResult.fieldErrors?.["sections.1.data.title"] ===
        "Enter a section heading",
  );
  assert.equal(dbWrites.count, 0);
  assert.equal(dbWrites.setupProgressUpdates, 0);
});

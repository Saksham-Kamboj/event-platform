import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { loadEnvConfig } from "@next/env";
import { createDefaultLandingPage } from "../src/lib/landing-page-defaults";
import {
  adminSeedEnvSchema,
  demoOrganizationEnvSchema,
  getServerEnv,
} from "../src/lib/env";
import { eventSchema } from "../src/lib/validations/event";
import { defaultRegistrationFields } from "../src/lib/validations/registration-form";
import { connectDB } from "../src/lib/db";
import { EventModel } from "../src/models/event";
import { FormFieldModel } from "../src/models/form-field";
import { LandingPageModel } from "../src/models/landing-page";
import { OrganizationModel } from "../src/models/organization";
import { TicketCategoryModel } from "../src/models/ticket-category";

loadEnvConfig(process.cwd());

function required<T>(result: { success: boolean; data?: T; error?: Error }) {
  if (!result.success || !result.data) {
    throw new Error("Set valid admin and demo organization seed values.");
  }
  return result.data;
}

async function seedAdmin(environment: ReturnType<typeof getServerEnv>) {
  const admin = required(
    adminSeedEnvSchema.safeParse({
      ADMIN_NAME:
        environment.ADMIN_NAME ??
        (environment.NODE_ENV === "production"
          ? undefined
          : "Gatherly Platform Admin"),
      ADMIN_EMAIL:
        environment.ADMIN_EMAIL ??
        (environment.NODE_ENV === "production"
          ? undefined
          : "admin@gatherly.local"),
      ADMIN_PHONE:
        environment.ADMIN_PHONE ??
        (environment.NODE_ENV === "production" ? undefined : "+1 555 010 1000"),
      ADMIN_PASSWORD:
        environment.ADMIN_PASSWORD ??
        (environment.NODE_ENV === "production" ? undefined : "DemoAdmin123!"),
    }),
  );
  if (
    environment.NODE_ENV === "production" &&
    (admin.ADMIN_EMAIL === "admin@gatherly.local" ||
      admin.ADMIN_PASSWORD === "DemoAdmin123!")
  ) {
    throw new Error(
      "Replace the local demo admin credentials before production seeding.",
    );
  }
  const existing = await OrganizationModel.findOne({ email: admin.ADMIN_EMAIL })
    .select("role")
    .lean();
  if (existing && existing.role !== "ADMIN") {
    throw new Error("ADMIN_EMAIL is already used by an organization account.");
  }

  const passwordHash = await bcrypt.hash(admin.ADMIN_PASSWORD, 12);
  const account = await OrganizationModel.findOneAndUpdate(
    { email: admin.ADMIN_EMAIL },
    {
      name: admin.ADMIN_NAME,
      email: admin.ADMIN_EMAIL,
      phone: admin.ADMIN_PHONE,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    },
    { upsert: true, new: true, runValidators: true },
  );
  console.info(`Admin account ready: ${account.email}`);
}

function dateInDays(days: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function toIstDateTime(value: string) {
  return new Date(`${value}:00+05:30`);
}

async function seedDemoOrganization(
  environment: ReturnType<typeof getServerEnv>,
) {
  const demoOrg = required(
    demoOrganizationEnvSchema.safeParse({
      DEMO_ORG_NAME: environment.DEMO_ORG_NAME ?? "Gatherly Demo Organization",
      DEMO_ORG_EMAIL: environment.DEMO_ORG_EMAIL ?? "organizer@gatherly.local",
      DEMO_ORG_PHONE: environment.DEMO_ORG_PHONE ?? "+1 555 010 2000",
      DEMO_ORG_PASSWORD: environment.DEMO_ORG_PASSWORD ?? "DemoOrg123!",
    }),
  );
  const existing = await OrganizationModel.findOne({
    email: demoOrg.DEMO_ORG_EMAIL,
  })
    .select("role")
    .lean();
  if (existing && existing.role !== "ORG") {
    throw new Error("DEMO_ORG_EMAIL is already used by an admin account.");
  }

  const passwordHash = await bcrypt.hash(demoOrg.DEMO_ORG_PASSWORD, 12);
  const organization = await OrganizationModel.findOneAndUpdate(
    { email: demoOrg.DEMO_ORG_EMAIL },
    {
      name: demoOrg.DEMO_ORG_NAME,
      email: demoOrg.DEMO_ORG_EMAIL,
      phone: demoOrg.DEMO_ORG_PHONE,
      passwordHash,
      description: "A demo workspace for exploring Gatherly event management.",
      role: "ORG",
      isActive: true,
    },
    { upsert: true, new: true, runValidators: true },
  );
  console.info(`Demo organization ready: ${organization.email}`);
  return organization;
}

async function seedDemoEvent(organization: {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone: string;
}) {
  const eventDate = dateInDays(60);
  const registrationStart = `${dateInDays(1)}T09:00`;
  const registrationEnd = `${eventDate}T09:00`;
  const eventInput = eventSchema.safeParse({
    name: "Gatherly Community Summit",
    description:
      "A one-day gathering for event organizers, creators and community builders.",
    category: "Technology",
    date: eventDate,
    startTime: "10:00",
    endTime: "16:00",
    mode: "OFFLINE",
    venue: "The Gatherly Hall, Bengaluru",
    organizerName: organization.name,
    contactEmail: organization.email,
    contactPhone: organization.phone,
    maxRegistrations: 120,
    registrationStart,
    registrationEnd,
  });
  if (!eventInput.success) {
    throw new Error(
      eventInput.error.issues[0]?.message ?? "Demo event details are invalid.",
    );
  }

  const slug = `gatherly-community-summit-demo-${organization._id.toString().slice(-6)}`;
  const event = await EventModel.findOneAndUpdate(
    { organizationId: organization._id, slug },
    {
      $set: {
        ...eventInput.data,
        date: new Date(`${eventInput.data.date}T00:00:00+05:30`),
        registrationStart: toIstDateTime(registrationStart),
        registrationEnd: toIstDateTime(registrationEnd),
        organizationId: organization._id,
        slug,
        status: "PUBLISHED",
      },
      $setOnInsert: { registrationCount: 0 },
    },
    { upsert: true, new: true, runValidators: true },
  );

  await TicketCategoryModel.updateOne(
    { eventId: event._id, name: "General Admission" },
    {
      $setOnInsert: {
        eventId: event._id,
        name: "General Admission",
        description: "Free admission to the full-day summit.",
        quantity: 120,
        soldCount: 0,
        order: 0,
      },
    },
    { upsert: true, setDefaultsOnInsert: true },
  );

  if (!(await FormFieldModel.exists({ eventId: event._id }))) {
    await FormFieldModel.insertMany(
      defaultRegistrationFields.map((field) => ({
        ...field,
        eventId: event._id,
      })),
    );
  }

  const landingPage = createDefaultLandingPage({
    name: event.name,
    description: event.description,
    venue: event.venue,
  });
  await LandingPageModel.updateOne(
    { eventId: event._id },
    { $setOnInsert: { eventId: event._id, ...landingPage } },
    { upsert: true, setDefaultsOnInsert: true },
  );

  console.info(`Demo event ready: /event/${event.slug}`);
}

async function seed() {
  const environment = getServerEnv();
  await connectDB();
  await seedAdmin(environment);

  if (environment.NODE_ENV !== "production") {
    const organization = await seedDemoOrganization(environment);
    await seedDemoEvent(organization);
  }
}

seed()
  .catch((error: unknown) => {
    console.error(
      "Seed failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });

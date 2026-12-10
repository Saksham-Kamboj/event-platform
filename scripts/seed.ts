import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { loadEnvConfig } from "@next/env";
import {
  adminSeedEnvSchema,
  demoOrganizationEnvSchema,
  getServerEnv,
} from "../src/lib/env";
import { connectDB } from "../src/lib/db";
import { OrganizationModel } from "../src/models/organization";

loadEnvConfig(process.cwd());

/** Returns the validated value or reports the missing required configuration. */
function required<T>(result: { success: boolean; data?: T; error?: Error }) {
  if (!result.success || !result.data) {
    throw new Error("Set valid admin and demo organization seed values.");
  }
  return result.data;
}

/** Creates the initial admin records used by development setup. */
async function seedAdmin(environment: ReturnType<typeof getServerEnv>) {
  const admin = required(
    adminSeedEnvSchema.safeParse({
      ADMIN_NAME: environment.ADMIN_NAME,
      ADMIN_EMAIL: environment.ADMIN_EMAIL,
      ADMIN_PHONE: environment.ADMIN_PHONE,
      ADMIN_PASSWORD: environment.ADMIN_PASSWORD,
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
    { upsert: true, returnDocument: "after", runValidators: true },
  );
  console.info(`Admin account ready: ${account.email}`);
}

/** Creates the initial demo organization records used by development setup. */
async function seedDemoOrganization(
  environment: ReturnType<typeof getServerEnv>,
) {
  const demoOrg = required(
    demoOrganizationEnvSchema.safeParse({
      DEMO_ORG_NAME: environment.DEMO_ORG_NAME,
      DEMO_ORG_EMAIL: environment.DEMO_ORG_EMAIL,
      DEMO_ORG_PHONE: environment.DEMO_ORG_PHONE,
      DEMO_ORG_PASSWORD: environment.DEMO_ORG_PASSWORD,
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
    { upsert: true, returnDocument: "after", runValidators: true },
  );
  console.info(`Demo organization ready: ${organization.email}`);
}

/** Creates the initial seed records used by development setup. */
async function seed() {
  const environment = getServerEnv();
  await connectDB();
  await seedAdmin(environment);

  if (environment.NODE_ENV !== "production") {
    await seedDemoOrganization(environment);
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

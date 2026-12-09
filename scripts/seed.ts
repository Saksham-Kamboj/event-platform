import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { loadEnvConfig } from "@next/env";
import { connectDB } from "../src/lib/db";
import { adminSeedEnvSchema, getServerEnv } from "../src/lib/env";
import { OrganizationModel } from "../src/models/organization";

loadEnvConfig(process.cwd());

async function seedAdmin() {
  const environment = getServerEnv();
  const parsed = adminSeedEnvSchema.safeParse({
    ADMIN_NAME: environment.ADMIN_NAME,
    ADMIN_EMAIL: environment.ADMIN_EMAIL,
    ADMIN_PHONE: environment.ADMIN_PHONE,
    ADMIN_PASSWORD: environment.ADMIN_PASSWORD,
  });
  if (!parsed.success)
    throw new Error(
      "Set valid ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE and ADMIN_PASSWORD values.",
    );
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD } = parsed.data;
  await connectDB();

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await OrganizationModel.findOneAndUpdate(
    { email: ADMIN_EMAIL },
    {
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      phone: ADMIN_PHONE,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    },
    { upsert: true, new: true, runValidators: true },
  );
  console.info("Platform administrator is ready.");
}

seedAdmin()
  .catch((error: unknown) => {
    console.error(
      "Admin setup failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });

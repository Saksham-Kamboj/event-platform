import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { loadEnvConfig } from "@next/env";
import { z } from "zod";
import { connectDB } from "../src/lib/db";
import { OrganizationModel } from "../src/models/organization";

loadEnvConfig(process.cwd());

const adminSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(7).max(20),
  password: z.string().min(8).max(72),
});

async function seedAdmin() {
  const parsed = adminSchema.safeParse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    phone: process.env.ADMIN_PHONE,
    password: process.env.ADMIN_PASSWORD,
  });
  if (!parsed.success)
    throw new Error(
      "Set valid ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE and ADMIN_PASSWORD values.",
    );
  const admin = parsed.data;
  await connectDB();

  const passwordHash = await bcrypt.hash(admin.password, 12);
  await OrganizationModel.findOneAndUpdate(
    { email: admin.email },
    {
      name: admin.name,
      email: admin.email,
      phone: admin.phone,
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

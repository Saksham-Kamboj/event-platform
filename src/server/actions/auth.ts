"use server";

import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { OrganizationModel } from "@/models/organization";
import { registerSchema } from "@/lib/validations/auth";

export async function registerOrganization(input: unknown) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid details",
    };
  try {
    await connectDB();
    const exists = await OrganizationModel.exists({ email: parsed.data.email });
    if (exists)
      return {
        ok: false as const,
        error: "An account with this email already exists",
      };
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const org = await OrganizationModel.create({
      name: parsed.data.organizationName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      passwordHash,
      description: parsed.data.description,
      logoUrl: parsed.data.logoUrl,
    });
    return { ok: true as const, data: { id: org.id } };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      return {
        ok: false as const,
        error: "An account with this email already exists",
      };
    }
    console.error(
      "Organization registration failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return {
      ok: false as const,
      error: "Could not create your account. Please try again.",
    };
  }
}

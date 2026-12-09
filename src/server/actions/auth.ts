"use server";

import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { OrganizationModel } from "@/models/organization";
import { registerSchema } from "@/lib/validations/auth";
import { hasValidRegistrationFileSignature } from "@/server/uploads/registration-files";
import {
  deleteOrganizationLogo,
  OrganizationLogoUploadError,
  uploadOrganizationLogo,
} from "@/server/uploads/organization-logo";

export async function registerOrganization(formData: FormData) {
  const parsed = registerSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );
  if (!parsed.success)
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid details",
    };

  const { logoFile, ...organizationData } = parsed.data;
  if (logoFile && !(await hasValidRegistrationFileSignature(logoFile))) {
    return { ok: false as const, error: "The logo file is not a valid image" };
  }

  let uploadedLogo: Awaited<ReturnType<typeof uploadOrganizationLogo>> | null =
    null;
  try {
    await connectDB();
    const exists = await OrganizationModel.exists({
      email: organizationData.email,
    });
    if (exists)
      return {
        ok: false as const,
        error: "An account with this email already exists",
      };

    if (logoFile) uploadedLogo = await uploadOrganizationLogo(logoFile);
    const passwordHash = await bcrypt.hash(organizationData.password, 12);
    const org = await OrganizationModel.create({
      name: organizationData.organizationName,
      email: organizationData.email,
      phone: organizationData.phone,
      passwordHash,
      description: organizationData.description,
      logoUrl: uploadedLogo?.secureUrl,
    });
    return { ok: true as const, data: { id: org.id } };
  } catch (error) {
    if (uploadedLogo) {
      try {
        await deleteOrganizationLogo(uploadedLogo.publicId);
      } catch {
        console.error("Organization logo cleanup failed");
      }
    }
    if (error instanceof OrganizationLogoUploadError) {
      return {
        ok: false as const,
        error:
          "Logo upload is unavailable. Check the Cloudinary configuration.",
      };
    }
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

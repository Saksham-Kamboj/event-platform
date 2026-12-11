"use server";

import bcrypt from "bcryptjs";
import { updateTag } from "next/cache";
import { connectDB } from "@/lib/db";
import { headers } from "next/headers";
import { cacheTags } from "@/server/cache-tags";
import { OrganizationModel } from "@/models/organization";
import { registerSchema } from "@/lib/validations/auth";
import { collectFieldErrors } from "@/lib/validations/errors";
import { hasValidRegistrationFileSignature } from "@/server/uploads/registration-files";
import {
  deleteOrganizationLogo,
  OrganizationLogoUploadError,
  uploadOrganizationLogo,
} from "@/server/uploads/organization-logo";
import { checkRateLimit, getClientIp } from "@/server/rate-limit";

type UploadedLogo = Awaited<ReturnType<typeof uploadOrganizationLogo>>;

async function cleanupUploadedLogo(uploadedLogo: UploadedLogo | null) {
  if (!uploadedLogo) return;
  try {
    await deleteOrganizationLogo(uploadedLogo.publicId);
  } catch {
    console.error("Organization logo cleanup failed");
  }
}

function mapRegistrationError(error: unknown) {
  if (error instanceof OrganizationLogoUploadError) {
    return {
      ok: false as const,
      error: "Logo upload is unavailable. Check the Cloudinary configuration.",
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

/** Registers the organization record after validating its submitted data. */
export async function registerOrganization(formData: FormData) {
  const parsed = registerSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );
  if (!parsed.success)
    return {
      ok: false as const,
      error:
        parsed.error.issues[0]?.message ??
        "Please review the highlighted fields.",
      fieldErrors: collectFieldErrors(parsed.error.issues),
    };

  const ip = getClientIp(await headers());
  const rateLimit = await checkRateLimit({
    scope: "org-signup",
    identity: ip,
    limit: 5,
    windowSeconds: 60 * 60,
  });
  if (!rateLimit.allowed) {
    return {
      ok: false as const,
      error: "Too many attempts. Please try again later.",
    };
  }

  const { logoFile, ...organizationData } = parsed.data;
  if (logoFile && !(await hasValidRegistrationFileSignature(logoFile))) {
    return {
      ok: false as const,
      error: "The logo file is not a valid image",
      fieldErrors: { logoFile: "The logo file is not a valid image" },
    };
  }

  let uploadedLogo: UploadedLogo | null = null;
  try {
    await connectDB();
    const exists = await OrganizationModel.exists({
      email: organizationData.email,
    });
    if (exists)
      return {
        ok: false as const,
        error: "An account with this email already exists",
        fieldErrors: { email: "An account with this email already exists" },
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
    updateTag(cacheTags.adminSummary);
    return { ok: true as const, data: { id: org.id } };
  } catch (error) {
    await cleanupUploadedLogo(uploadedLogo);
    return mapRegistrationError(error);
  }
}

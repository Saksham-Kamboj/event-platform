"use server";

import { revalidatePath, updateTag } from "next/cache";
import { cacheTags } from "@/server/cache-tags";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { routes } from "@/lib/routes";
import { isAppRole } from "@/lib/rbac";
import { OrganizationModel } from "@/models/organization";
import { profileSchema } from "@/lib/validations/profile";
import { collectFieldErrors } from "@/lib/validations/errors";
import { hasValidRegistrationFileSignature } from "@/server/uploads/registration-files";
import {
  deleteOrganizationLogo,
  OrganizationLogoUploadError,
  uploadOrganizationLogo,
} from "@/server/uploads/organization-logo";

type UploadedLogo = Awaited<ReturnType<typeof uploadOrganizationLogo>>;

async function cleanupProfileLogo(uploadedLogo: UploadedLogo | null) {
  if (!uploadedLogo) return;
  try {
    await deleteOrganizationLogo(uploadedLogo.publicId);
  } catch {
    console.error("Profile logo cleanup failed");
  }
}

function mapProfileUpdateError(error: unknown) {
  if (error instanceof OrganizationLogoUploadError) {
    return {
      ok: false as const,
      error: "Logo upload is unavailable. Check the Cloudinary configuration.",
    };
  }
  if (error instanceof Error && "code" in error && error.code === 11000) {
    return { ok: false as const, error: "This email is already in use." };
  }
  console.error(
    "Account profile update failed:",
    error instanceof Error ? error.name : "Unknown error",
  );
  return {
    ok: false as const,
    error: "Could not save your profile. Please try again.",
  };
}

/** Updates the account profile record using the supplied values. */
export async function updateAccountProfile(formData: FormData) {
  const session = await auth();
  const accountId = session?.user?.orgId;
  const role = session?.user?.role;
  if (!accountId || !isAppRole(role)) {
    return { ok: false as const, error: "Sign in to update your profile." };
  }

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    description: formData.get("description"),
    logoFile: formData.get("logoFile"),
    removeLogo: formData.get("removeLogo") === "on",
  });
  if (!parsed.success) {
    return {
      ok: false as const,
      error: "Please review the highlighted fields.",
      fieldErrors: collectFieldErrors(parsed.error.issues),
    };
  }

  const { logoFile, removeLogo, ...profileData } = parsed.data;
  if (logoFile && !(await hasValidRegistrationFileSignature(logoFile))) {
    return {
      ok: false as const,
      error: "The logo file is not a valid image.",
      fieldErrors: { logoFile: "The logo file is not a valid image." },
    };
  }

  let uploadedLogo: UploadedLogo | null = null;
  try {
    await connectDB();
    const duplicate = await OrganizationModel.exists({
      email: profileData.email,
      _id: { $ne: accountId },
    });
    if (duplicate) {
      return {
        ok: false as const,
        error: "This email is already in use.",
        fieldErrors: { email: "This email is already in use." },
      };
    }

    if (logoFile) uploadedLogo = await uploadOrganizationLogo(logoFile);
    const update = {
      ...profileData,
      ...(uploadedLogo ? { logoUrl: uploadedLogo.secureUrl } : {}),
      ...(removeLogo ? { logoUrl: null } : {}),
    };
    const profile = await OrganizationModel.findOneAndUpdate(
      { _id: accountId, role, isActive: true },
      update,
      { returnDocument: "after", runValidators: true },
    )
      .select("_id")
      .lean();
    if (!profile) {
      await cleanupProfileLogo(uploadedLogo);
      return { ok: false as const, error: "Profile not found." };
    }

    updateTag(cacheTags.publishedEvents);
    revalidatePath(routes.dashboard.profile);
    revalidatePath(routes.dashboard.home, "layout");
    return { ok: true as const };
  } catch (error) {
    await cleanupProfileLogo(uploadedLogo);
    return mapProfileUpdateError(error);
  }
}

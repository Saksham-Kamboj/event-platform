import { v2 as cloudinary } from "cloudinary";
import { cloudinaryEnvSchema, getServerEnv } from "@/lib/env";

export class OrganizationLogoUploadError extends Error {}

/** Configures the cloudinary resource from the available settings. */
function configureCloudinary() {
  const environment = cloudinaryEnvSchema.safeParse(getServerEnv());
  if (!environment.success) {
    throw new OrganizationLogoUploadError("Cloudinary is not configured");
  }

  cloudinary.config({
    cloud_name: environment.data.CLOUDINARY_CLOUD_NAME,
    api_key: environment.data.CLOUDINARY_API_KEY,
    api_secret: environment.data.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/** Uploads the organization logo file to its configured storage. */
export async function uploadOrganizationLogo(file: File) {
  configureCloudinary();
  const dataUri = `data:${file.type};base64,${Buffer.from(
    await file.arrayBuffer(),
  ).toString("base64")}`;
  const uploaded = await cloudinary.uploader.upload(dataUri, {
    folder: "gatherly/organizations/logos",
    resource_type: "image",
  });

  return { secureUrl: uploaded.secure_url, publicId: uploaded.public_id };
}

/** Deletes the organization logo record and associated data when applicable. */
export async function deleteOrganizationLogo(publicId: string) {
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
}

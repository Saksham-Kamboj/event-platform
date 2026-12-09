import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { cloudinaryEnvSchema, getServerEnv } from "@/lib/env";

export type UploadedRegistrationFile = {
  secureUrl: string;
  publicId: string;
  resourceType: string;
};

export class CloudinaryNotConfiguredError extends Error {}

function configureCloudinary() {
  const environment = cloudinaryEnvSchema.safeParse(getServerEnv());
  if (!environment.success) {
    throw new CloudinaryNotConfiguredError();
  }

  cloudinary.config({
    cloud_name: environment.data.CLOUDINARY_CLOUD_NAME,
    api_key: environment.data.CLOUDINARY_API_KEY,
    api_secret: environment.data.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export async function hasValidRegistrationFileSignature(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const startsWith = (...expected: number[]) =>
    expected.every((byte, index) => bytes[index] === byte);

  switch (file.type) {
    case "application/pdf":
      return startsWith(0x25, 0x50, 0x44, 0x46, 0x2d);
    case "image/jpeg":
      return startsWith(0xff, 0xd8, 0xff);
    case "image/png":
      return startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case "image/webp":
      return (
        startsWith(0x52, 0x49, 0x46, 0x46) &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    default:
      return false;
  }
}

export async function uploadRegistrationFile(
  file: File,
  eventId: string,
  fieldKey: string,
): Promise<UploadedRegistrationFile> {
  configureCloudinary();
  const dataUri = `data:${file.type};base64,${Buffer.from(
    await file.arrayBuffer(),
  ).toString("base64")}`;
  const uploaded = await cloudinary.uploader.upload(dataUri, {
    folder: `gatherly/events/${eventId}/registrations`,
    public_id: `${fieldKey.toLowerCase()}-${randomUUID()}`,
    resource_type: "auto",
    use_filename: false,
    unique_filename: false,
  });

  return {
    secureUrl: uploaded.secure_url,
    publicId: uploaded.public_id,
    resourceType: uploaded.resource_type,
  };
}

export async function deleteRegistrationFile(
  uploaded: UploadedRegistrationFile,
) {
  configureCloudinary();
  await cloudinary.uploader.destroy(uploaded.publicId, {
    resource_type: uploaded.resourceType,
  });
}

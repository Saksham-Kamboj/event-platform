import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import { cloudinaryEnvSchema, getServerEnv } from "@/lib/env";

export const registrationFileReferenceSchema = z
  .object({
    kind: z.literal("registration-file"),
    publicId: z
      .string()
      .min(1)
      .max(512)
      .regex(/^[a-z\d_./-]+$/i)
      .refine((value) => !value.split("/").includes("..")),
    resourceType: z.enum(["image", "raw"]),
    format: z.enum(["pdf", "jpg", "jpeg", "png", "webp"]),
    mimeType: z.enum([
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ]),
    originalFilename: z.string().min(1).max(255),
  })
  .superRefine((file, context) => {
    const isPdf = file.format === "pdf";
    const expectedMimeType = {
      pdf: "application/pdf",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
    }[file.format];
    if (expectedMimeType !== file.mimeType) {
      context.addIssue({
        code: "custom",
        message: "File format and MIME type do not match",
      });
    }
    if (!isPdf && file.resourceType !== "image") {
      context.addIssue({
        code: "custom",
        message: "File resource type does not match its format",
      });
    }
  });

export type RegistrationFileReference = z.infer<
  typeof registrationFileReferenceSchema
>;
export type UploadedRegistrationFile = RegistrationFileReference;

export class CloudinaryNotConfiguredError extends Error {}

/** Configures the cloudinary resource from the available settings. */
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

/** Verifies uploaded file bytes against the file type declared by the browser. */
export async function hasValidRegistrationFileSignature(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  /** Checks whether the file bytes begin with the expected format signature. */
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

/** Uploads the registration file file to its configured storage. */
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
    type: "authenticated",
    use_filename: false,
    unique_filename: false,
  });

  const fileReference = registrationFileReferenceSchema.safeParse({
    kind: "registration-file",
    publicId: uploaded.public_id,
    resourceType: uploaded.resource_type as "image" | "raw",
    format: uploaded.format as RegistrationFileReference["format"],
    mimeType: file.type as RegistrationFileReference["mimeType"],
    originalFilename: file.name.split(/[\\/]/).pop()?.slice(0, 255) || "upload",
  });
  if (!fileReference.success) {
    await cloudinary.uploader.destroy(uploaded.public_id, {
      resource_type: uploaded.resource_type,
      type: "authenticated",
    });
    throw new Error("Uploaded file metadata is not supported");
  }
  return fileReference.data;
}

/** Deletes the registration file record and associated data when applicable. */
export async function deleteRegistrationFile(
  uploaded: UploadedRegistrationFile,
) {
  configureCloudinary();
  await cloudinary.uploader.destroy(uploaded.publicId, {
    resource_type: uploaded.resourceType,
    type: "authenticated",
  });
}

/** Checks that a stored registration-file reference belongs to the requested event. */
export function isRegistrationFileReference(
  value: unknown,
  eventId: string,
): value is RegistrationFileReference {
  const parsed = registrationFileReferenceSchema.safeParse(value);
  return (
    parsed.success &&
    parsed.data.publicId.startsWith(`gatherly/events/${eventId}/registrations/`)
  );
}

/** Creates the registration file download url record or value required by this feature. */
export function createRegistrationFileDownloadUrl(
  file: RegistrationFileReference,
) {
  configureCloudinary();
  return cloudinary.utils.private_download_url(file.publicId, file.format, {
    resource_type: file.resourceType,
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 120,
    attachment: true,
  });
}

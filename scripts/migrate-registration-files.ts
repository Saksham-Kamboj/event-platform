import { loadEnvConfig } from "@next/env";
import { v2 as cloudinary } from "cloudinary";
import { connectDB } from "../src/lib/db";
import { cloudinaryEnvSchema, getServerEnv } from "../src/lib/env";
import { RegistrationModel } from "../src/models/registration";
import { registrationFileReferenceSchema } from "../src/server/uploads/registration-files";

loadEnvConfig(process.cwd());

const environment = cloudinaryEnvSchema.parse(getServerEnv());
cloudinary.config({
  cloud_name: environment.CLOUDINARY_CLOUD_NAME,
  api_key: environment.CLOUDINARY_API_KEY,
  api_secret: environment.CLOUDINARY_API_SECRET,
  secure: true,
});

const applyChanges = process.argv.includes("--apply");
const cloudName = environment.CLOUDINARY_CLOUD_NAME;
const fileTypes = {
  pdf: { resourceType: "raw", mimeType: "application/pdf" },
  jpg: { resourceType: "image", mimeType: "image/jpeg" },
  jpeg: { resourceType: "image", mimeType: "image/jpeg" },
  png: { resourceType: "image", mimeType: "image/png" },
  webp: { resourceType: "image", mimeType: "image/webp" },
} as const;

function parseLegacyCloudinaryUrl(value: string, eventId: string) {
  try {
    const url = new URL(value);
    if (url.hostname !== "res.cloudinary.com") return null;
    const segments = url.pathname.split("/").filter(Boolean);
    if (segments[0] !== cloudName) return null;
    const resourceType = segments[1];
    if (
      !(["image", "raw"] as const).includes(resourceType as "image" | "raw")
    ) {
      return null;
    }
    const uploadIndex = segments.indexOf("upload");
    if (uploadIndex !== 2 || segments.length <= uploadIndex + 1) return null;
    const path = segments.slice(uploadIndex + 1);
    if (/^v\d+$/.test(path[0] ?? "")) path.shift();
    const last = path.pop();
    if (!last) return null;
    const extension = last.split(".").pop()?.toLowerCase();
    if (!extension || !(extension in fileTypes)) return null;
    const publicId = [
      ...path,
      resourceType === "raw" ? last : last.replace(/\.[^.]+$/, ""),
    ].join("/");
    if (!publicId.startsWith(`gatherly/events/${eventId}/registrations/`)) {
      return null;
    }
    const fieldKey = publicId
      .slice(`gatherly/events/${eventId}/registrations/`.length)
      .split("/")
      .at(-1)
      ?.split("-")[0];
    if (!fieldKey || !/^[a-z][a-z0-9_]{0,63}$/i.test(fieldKey)) return null;
    const type = fileTypes[extension as keyof typeof fileTypes];
    return {
      fieldKey,
      file: registrationFileReferenceSchema.parse({
        kind: "registration-file",
        publicId,
        resourceType,
        format: extension,
        mimeType: type.mimeType,
        originalFilename: `registration-file.${extension}`,
      }),
    };
  } catch {
    return null;
  }
}

async function main() {
  await connectDB();
  let scanned = 0;
  let eligible = 0;
  let migrated = 0;
  let skipped = 0;
  let cloudinaryUrls = 0;
  let registrationFolderUrls = 0;
  let otherCloudinaryAccounts = 0;
  const cursor = RegistrationModel.find({})
    .select("eventId answers")
    .lean()
    .cursor();

  for await (const registration of cursor) {
    scanned += 1;
    if (!registration.answers || typeof registration.answers !== "object")
      continue;
    const answers = registration.answers as Record<string, unknown>;
    for (const [key, value] of Object.entries(answers)) {
      if (typeof value !== "string") continue;
      try {
        const url = new URL(value);
        const segments = url.pathname.split("/").filter(Boolean);
        if (url.hostname === "res.cloudinary.com") {
          cloudinaryUrls += 1;
          if (
            url.pathname.includes("/gatherly/events/") &&
            url.pathname.includes("/registrations/")
          ) {
            registrationFolderUrls += 1;
          }
          if (segments[0] !== cloudName) otherCloudinaryAccounts += 1;
        }
      } catch {
        // Non-URL registration answers are expected and ignored.
      }
      const parsed = parseLegacyCloudinaryUrl(
        value,
        String(registration.eventId),
      );
      if (!parsed || parsed.fieldKey !== key) continue;
      eligible += 1;
      if (!applyChanges) continue;

      try {
        const privatePublicId = `${parsed.file.publicId}-private`;
        const privateFile = { ...parsed.file, publicId: privatePublicId };
        try {
          await cloudinary.api.resource(privatePublicId, {
            resource_type: parsed.file.resourceType,
            type: "authenticated",
          });
        } catch (error) {
          if (
            typeof error !== "object" ||
            error === null ||
            !("http_code" in error) ||
            error.http_code !== 404
          ) {
            throw error;
          }
          await cloudinary.uploader.rename(
            parsed.file.publicId,
            privatePublicId,
            {
              resource_type: parsed.file.resourceType,
              type: "upload",
              to_type: "authenticated",
              invalidate: true,
            },
          );
        }
        const result = await RegistrationModel.updateOne(
          {
            _id: registration._id,
            eventId: registration.eventId,
            [`answers.${key}`]: value,
          },
          { $set: { [`answers.${key}`]: privateFile } },
        );
        if (result.modifiedCount) migrated += 1;
        else skipped += 1;
      } catch {
        skipped += 1;
        console.error(
          `Could not migrate one file on registration ${registration._id}`,
        );
      }
    }
  }

  console.info(
    JSON.stringify({
      mode: applyChanges ? "apply" : "dry-run",
      scanned,
      eligible,
      migrated,
      skipped,
      cloudinaryUrls,
      registrationFolderUrls,
      otherCloudinaryAccounts,
    }),
  );
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Migration failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    const mongoose = await import("mongoose");
    await mongoose.default.disconnect();
  });

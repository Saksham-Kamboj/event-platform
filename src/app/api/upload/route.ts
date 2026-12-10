import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { cloudinaryEnvSchema, getServerEnv } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/server/rate-limit";

export const runtime = "nodejs";

const maxImageSize = 5 * 1024 * 1024;
const maxRequestSize = maxImageSize + 128 * 1024;
const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const uploadSchema = z.object({
  kind: z.enum(["banner", "logo", "gallery", "section"]),
  file: z
    .custom<File>(
      (value): value is File =>
        typeof File !== "undefined" && value instanceof File,
    )
    .refine((file) => file.size > 0, "Choose an image to upload")
    .refine(
      (file) => file.size <= maxImageSize,
      "Image must be 5 MB or smaller",
    )
    .refine(
      (file) => allowedImageTypes.has(file.type),
      "Use a JPG, PNG or WebP image",
    ),
});

/** Handles the HTTP POST request in upload. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403 },
    );
  }

  const session = await auth();
  const organizationId = session?.user?.orgId;
  if (!organizationId) {
    return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  }
  if (session.user.role !== "ORG") {
    return NextResponse.json(
      { error: "Organization access is required" },
      { status: 403 },
    );
  }

  const ip = getClientIp(request.headers);
  const [userLimit, ipLimit] = await Promise.all([
    checkRateLimit({
      scope: "image-upload-org",
      identity: organizationId,
      limit: 100,
      windowSeconds: 60 * 60,
    }),
    checkRateLimit({
      scope: "image-upload-ip",
      identity: `${organizationId}:${ip}`,
      limit: 30,
      windowSeconds: 15 * 60,
    }),
  ]);
  if (!userLimit.allowed || !ipLimit.allowed) {
    const retryAfter = Math.max(
      userLimit.retryAfterSeconds,
      ipLimit.retryAfterSeconds,
    );
    return NextResponse.json(
      { error: "Too many uploads. Please try again later." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const parsedLength = z.coerce
      .number()
      .int()
      .positive()
      .safeParse(contentLength);
    if (!parsedLength.success || parsedLength.data > maxRequestSize) {
      return NextResponse.json(
        { error: "Image must be 5 MB or smaller" },
        { status: 413 },
      );
    }
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Choose an image to upload" },
      { status: 400 },
    );
  }

  const parsed = uploadSchema.safeParse({
    kind: formData.get("kind"),
    file: formData.get("file"),
  });
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Choose a valid image to upload",
      },
      { status: 400 },
    );
  }

  const environment = cloudinaryEnvSchema.safeParse(getServerEnv());
  if (!environment.success) {
    return NextResponse.json(
      { error: "Cloudinary is not configured on the server" },
      { status: 503 },
    );
  }

  cloudinary.config({
    cloud_name: environment.data.CLOUDINARY_CLOUD_NAME,
    api_key: environment.data.CLOUDINARY_API_KEY,
    api_secret: environment.data.CLOUDINARY_API_SECRET,
    secure: true,
  });

  try {
    const dataUri = `data:${parsed.data.file.type};base64,${Buffer.from(
      await parsed.data.file.arrayBuffer(),
    ).toString("base64")}`;
    const uploaded = await cloudinary.uploader.upload(dataUri, {
      folder: `gatherly/organizations/${organizationId}/events/${parsed.data.kind}`,
      resource_type: "image",
    });
    return NextResponse.json({ url: uploaded.secure_url });
  } catch {
    console.error("Cloudinary image upload failed");
    return NextResponse.json(
      {
        error:
          "Cloudinary upload failed. Check the server configuration and try again.",
      },
      { status: 502 },
    );
  }
}

import { z } from "zod";

const maxOrganizationLogoSize = 5 * 1024 * 1024;
const organizationLogoTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

/** Checks whether an uploaded organization logo meets the supported file constraints. */
function isFile(value: unknown): value is File {
  return typeof File !== "undefined" && value instanceof File;
}

const organizationLogoSchema = z.preprocess(
  (value) => (isFile(value) && value.size === 0 ? undefined : value),
  z
    .custom<File>(isFile, { message: "Choose a valid logo image" })
    .refine((file) => organizationLogoTypes.has(file.type), {
      message: "Use a JPG, PNG or WebP image",
    })
    .refine((file) => file.size <= maxOrganizationLogoSize, {
      message: "Logo image must be 5 MB or smaller",
    })
    .optional(),
);

export const registerSchema = z.object({
  organizationName: z.string().trim().min(2).max(100),
  email: z.string().trim().pipe(z.email()).toLowerCase(),
  phone: z.string().trim().min(7).max(20),
  password: z.string().min(8).max(72),
  description: z.string().trim().max(500).optional(),
  logoFile: organizationLogoSchema,
});
export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email()).toLowerCase(),
  password: z.string().min(1),
});

export const passwordResetRequestSchema = z.object({
  email: z.string().trim().pipe(z.email()).toLowerCase(),
});

export const passwordResetSchema = z
  .object({
    token: z.string().regex(/^[a-f\d]{64}$/i),
    password: z.string().min(8).max(72),
    confirmPassword: z.string().min(1),
  })
  .refine((input) => input.password === input.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

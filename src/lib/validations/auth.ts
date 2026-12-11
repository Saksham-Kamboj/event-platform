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
  organizationName: z
    .string()
    .trim()
    .min(2, "Enter an organization name (at least 2 characters)")
    .max(100, "Organization name must be 100 characters or fewer"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Enter a valid email address" })),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number (at least 7 characters)")
    .max(20, "Phone number must be 20 characters or fewer"),
  password: z
    .string()
    .min(8, "Enter a password (at least 8 characters)")
    .max(72, "Password must be 72 characters or fewer"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer")
    .optional(),
  logoFile: organizationLogoSchema,
});
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Enter a valid email address" })),
  password: z.string().min(1, "Enter your password"),
});

export const passwordResetRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Enter a valid email address" })),
});

export const passwordResetSchema = z
  .object({
    token: z
      .string()
      .regex(
        /^[a-f\d]{64}$/i,
        "This reset link is invalid. Request a new one.",
      ),
    password: z
      .string()
      .min(8, "Enter a password (at least 8 characters)")
      .max(72, "Password must be 72 characters or fewer"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((input) => input.password === input.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

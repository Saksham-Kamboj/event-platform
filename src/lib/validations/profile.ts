import { z } from "zod";

const logoFileSchema = z.preprocess(
  (value) =>
    value === null ||
    value === "" ||
    (typeof File !== "undefined" && value instanceof File && value.size === 0)
      ? undefined
      : value,
  z
    .custom<File>(
      (value) => typeof File !== "undefined" && value instanceof File,
      {
        message: "Choose a valid logo image",
      },
    )
    .refine(
      (file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type),
      {
        message: "Use a JPG, PNG or WebP image",
      },
    )
    .refine((file) => file.size <= 5 * 1024 * 1024, {
      message: "Logo image must be 5 MB or smaller",
    })
    .optional(),
);

export const profileSchema = z
  .object({
    name: z.string().trim().min(2, "Enter at least 2 characters").max(100),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email({ error: "Enter a valid email" })),
    phone: z.string().trim().min(7, "Enter a valid phone number").max(20),
    description: z.string().trim().max(500).optional(),
    logoFile: logoFileSchema,
    removeLogo: z.boolean(),
  })
  .refine((profile) => !(profile.removeLogo && profile.logoFile), {
    message: "Choose a new logo or remove the current one, not both",
    path: ["logoFile"],
  });

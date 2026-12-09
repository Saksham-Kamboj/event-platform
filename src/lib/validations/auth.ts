import { z } from "zod";
export const registerSchema = z.object({
  organizationName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(7).max(20),
  password: z.string().min(8).max(72),
  description: z.string().trim().max(500).optional(),
  logoUrl: z
    .string()
    .trim()
    .url()
    .optional()
    .or(z.literal(""))
    .transform((value) => value || undefined),
});
export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

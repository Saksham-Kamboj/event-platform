import { z } from "zod";
export const registerSchema = z.object({
  organizationName: z.string().min(2).max(100),
  email: z.email(),
  phone: z.string().min(7).max(20),
  password: z.string().min(8),
  description: z.string().max(500).optional(),
  logoUrl: z.url().optional().or(z.literal("")),
});
export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

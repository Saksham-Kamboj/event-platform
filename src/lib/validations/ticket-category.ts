import { z } from "zod";

export const ticketCategoryInputSchema = z.object({
  name: z.string().trim().min(2, "Enter a category name").max(80),
  description: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().max(500).optional(),
  ),
  quantity: z.preprocess(
    (value) => {
      if (value === "" || value === undefined || value === null) {
        return undefined;
      }
      if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed === "" ? undefined : Number(trimmed);
      }
      return value;
    },
    z
      .number({ error: "Enter a ticket quantity" })
      .refine(Number.isFinite, "Enter a valid ticket quantity")
      .int("Ticket quantity must be a whole number")
      .min(1, "Quantity must be at least one")
      .max(1_000_000, "Ticket quantity must be 1,000,000 or fewer"),
  ),
});

export const ticketCategoryStatusSchema = z.object({
  isActive: z.boolean(),
});

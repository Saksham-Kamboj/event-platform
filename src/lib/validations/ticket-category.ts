import { z } from "zod";

export const ticketCategoryInputSchema = z.object({
  name: z.string().trim().min(2, "Enter a category name").max(80),
  description: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().max(500).optional(),
  ),
  quantity: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() !== "" ? Number(value) : value,
    z.number().int().min(1, "Quantity must be at least one").max(1_000_000),
  ),
});

export type TicketCategoryInput = z.infer<typeof ticketCategoryInputSchema>;

export const ticketCategoryStatusSchema = z.object({
  isActive: z.boolean(),
});

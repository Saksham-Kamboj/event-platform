import { z } from "zod";
import { eventIdSchema } from "@/lib/validations/event";

const optionalSearch = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().max(100).optional(),
);

const optionalTicketId = z.preprocess(
  (value) => (value === "" || value === "all" ? undefined : value),
  eventIdSchema.optional(),
);

const optionalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  })
  .optional();

const pageNumber = z.preprocess((value) => {
  if (value === undefined) return 1;
  if (typeof value === "string" && /^\d+$/.test(value)) {
    return Number(value);
  }
  return value;
}, z.number().int().min(1).max(10_000));

export const participantFiltersSchema = z
  .object({
    q: optionalSearch,
    ticket: optionalTicketId,
    from: optionalDate,
    to: optionalDate,
    page: pageNumber,
  })
  .superRefine((filters, context) => {
    if (filters.from && filters.to && filters.from > filters.to) {
      context.addIssue({
        code: "custom",
        message: "Start date must be on or before end date",
        path: ["from"],
      });
    }
  });

export type ParticipantFilters = z.infer<typeof participantFiltersSchema>;

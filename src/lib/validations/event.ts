import { z } from "zod";
export const eventSchema = z.object({
  name: z.string().min(3).max(120),
  description: z.string().min(10),
  category: z.string().min(2),
  date: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  mode: z.enum(["ONLINE", "OFFLINE"]),
  venue: z.string().optional(),
  meetingLink: z.url().optional().or(z.literal("")),
  organizerName: z.string().min(2),
  contactEmail: z.email(),
  contactPhone: z.string().min(7),
  maxRegistrations: z.preprocess(
    (value) =>
      value === "" || value === undefined ? undefined : Number(value),
    z.number().int().positive().optional(),
  ),
});

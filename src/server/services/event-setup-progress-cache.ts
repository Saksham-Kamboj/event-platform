import { revalidatePath } from "next/cache";
import { routes, type EventSection } from "@/lib/routes";

const eventSetupSections = [
  "details",
  "media",
  "tickets",
  "form",
  "builder",
  "review",
  "settings",
] as const satisfies readonly EventSection[];

/** Refreshes progress on every event setup page after a status change. */
export function revalidateEventSetupProgress(eventId: string) {
  for (const section of eventSetupSections) {
    revalidatePath(routes.dashboard.events.section(eventId, section));
  }
}

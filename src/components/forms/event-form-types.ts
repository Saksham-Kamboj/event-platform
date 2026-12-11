import { formatDate, formatDateTime, formatTime } from "@/lib/utils";

export type EventFormValues = {
  name: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: "ONLINE" | "OFFLINE";
  venue: string;
  meetingLink: string;
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
  maxRegistrations: string;
  registrationCount?: number;
  registrationStart: string;
  registrationEnd: string;
  bannerUrl: string;
  logoUrl: string;
  galleryImages: string[];
  promotionalVideoUrl: string;
};

export type EventFormErrors = Record<string, string>;

/** Converts or formats event form values for its consumer. */
export function toEventFormValues(event: {
  name: string;
  description: string;
  category: string;
  date: Date;
  startTime: string;
  endTime: string;
  mode: "ONLINE" | "OFFLINE";
  venue?: string | null;
  meetingLink?: string | null;
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
  maxRegistrations?: number | null;
  registrationCount?: number | null;
  registrationStart?: Date | null;
  registrationEnd?: Date | null;
  bannerUrl?: string | null;
  logoUrl?: string | null;
  galleryImages?: string[];
  promotionalVideoUrl?: string | null;
}): EventFormValues {
  return {
    name: event.name,
    description: event.description,
    category: event.category,
    date: formatDate(event.date),
    startTime: formatTime(event.startTime),
    endTime: formatTime(event.endTime),
    mode: event.mode,
    venue: event.venue ?? "",
    meetingLink: event.meetingLink ?? "",
    organizerName: event.organizerName,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    maxRegistrations: event.maxRegistrations?.toString() ?? "",
    registrationCount: event.registrationCount ?? 0,
    registrationStart: event.registrationStart
      ? formatDateTime(event.registrationStart)
      : "",
    registrationEnd: event.registrationEnd
      ? formatDateTime(event.registrationEnd)
      : "",
    bannerUrl: event.bannerUrl ?? "",
    logoUrl: event.logoUrl ?? "",
    galleryImages: event.galleryImages ?? [],
    promotionalVideoUrl: event.promotionalVideoUrl ?? "",
  };
}

export const emptyEventFormValues: EventFormValues = {
  name: "",
  description: "",
  category: "Technology",
  date: "",
  startTime: "",
  endTime: "",
  mode: "OFFLINE",
  venue: "",
  meetingLink: "",
  organizerName: "",
  contactEmail: "",
  contactPhone: "",
  maxRegistrations: "",
  registrationCount: 0,
  registrationStart: "",
  registrationEnd: "",
  bannerUrl: "",
  logoUrl: "",
  galleryImages: [],
  promotionalVideoUrl: "",
};

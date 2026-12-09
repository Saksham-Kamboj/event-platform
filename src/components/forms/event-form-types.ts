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
  registrationStart: string;
  registrationEnd: string;
  bannerUrl: string;
  logoUrl: string;
  galleryImages: string[];
  promotionalVideoUrl: string;
};

export type EventFormErrors = Record<string, string>;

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
  registrationStart?: Date | null;
  registrationEnd?: Date | null;
  bannerUrl?: string | null;
  logoUrl?: string | null;
  galleryImages?: string[];
  promotionalVideoUrl?: string | null;
}): EventFormValues {
  const toIstDateTimeInput = (value?: Date | null) =>
    value
      ? new Date(value.getTime() + 330 * 60_000).toISOString().slice(0, 16)
      : "";

  return {
    name: event.name,
    description: event.description,
    category: event.category,
    date: event.date.toISOString().slice(0, 10),
    startTime: event.startTime,
    endTime: event.endTime,
    mode: event.mode,
    venue: event.venue ?? "",
    meetingLink: event.meetingLink ?? "",
    organizerName: event.organizerName,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    maxRegistrations: event.maxRegistrations?.toString() ?? "",
    registrationStart: toIstDateTimeInput(event.registrationStart),
    registrationEnd: toIstDateTimeInput(event.registrationEnd),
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
  registrationStart: "",
  registrationEnd: "",
  bannerUrl: "",
  logoUrl: "",
  galleryImages: [],
  promotionalVideoUrl: "",
};

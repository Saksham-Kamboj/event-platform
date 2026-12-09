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

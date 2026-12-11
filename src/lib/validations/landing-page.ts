import { z } from "zod";

export const landingSectionTypes = [
  "about",
  "schedule",
  "speakers",
  "sponsors",
  "venue",
  "faq",
  "contact",
] as const;

export type LandingSectionType = (typeof landingSectionTypes)[number];

export const landingSectionLabels: Record<LandingSectionType, string> = {
  about: "About the event",
  schedule: "Event schedule",
  speakers: "Speakers / guests",
  sponsors: "Sponsors",
  venue: "Venue details",
  faq: "FAQs",
  contact: "Organizer & contact",
};

const landingFontSchema = z.enum(["Geist", "Inter", "Serif", "Monospace"]);

const optionalWebUrl = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  z
    .url({ error: "Enter a valid URL" })
    .refine((value) => /^https?:\/\//i.test(value), "Use an HTTP or HTTPS URL")
    .optional(),
);

const optionalEmail = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z.email("Enter a valid email address").optional(),
);

const landingItemSchema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(120),
  description: z.string().trim().max(2000).default(""),
  imageUrl: optionalWebUrl,
  linkUrl: optionalWebUrl,
});

const landingSectionSchema = z.object({
  id: z.string().regex(/^[\da-z-]{1,80}$/i, "Invalid section identifier"),
  type: z.enum(landingSectionTypes),
  visible: z.boolean().default(true),
  data: z.object({
    title: z
      .string()
      .trim()
      .min(1, "Enter a section heading")
      .max(120, "Section heading must be 120 characters or fewer"),
    content: z.string().trim().max(5000).default(""),
    imageUrl: optionalWebUrl,
    linkUrl: optionalWebUrl,
    email: optionalEmail,
    phone: z.string().trim().max(40).default(""),
    organizerName: z.string().trim().max(120).optional().default(""),
    items: z.array(landingItemSchema).max(20).default([]),
  }),
});

export const landingPageSchema = z
  .object({
    template: z.enum(["classic", "editorial"]),
    theme: z.object({
      primary: z
        .string()
        .regex(/^#[\da-f]{6}$/i, "Choose a valid six-digit color"),
      font: landingFontSchema,
    }),
    headline: z.string().trim().max(120).optional().default(""),
    subheading: z.string().trim().max(600).optional().default(""),
    heroImageUrl: optionalWebUrl,
    sections: z.array(landingSectionSchema).min(1).max(7),
  })
  .superRefine((page, context) => {
    const sectionIds = new Set<string>();
    const sectionTypes = new Set<LandingSectionType>();

    page.sections.forEach((section, index) => {
      if (sectionIds.has(section.id)) {
        context.addIssue({
          code: "custom",
          message: "Section identifiers must be unique",
          path: ["sections", index, "id"],
        });
      }
      if (sectionTypes.has(section.type)) {
        context.addIssue({
          code: "custom",
          message: "Add each section type only once",
          path: ["sections", index, "type"],
        });
      }
      sectionIds.add(section.id);
      sectionTypes.add(section.type);
    });

    if (!page.sections.some((section) => section.visible)) {
      context.addIssue({
        code: "custom",
        message: "Keep at least one section visible",
        path: ["sections"],
      });
    }
  });

export type LandingPageData = z.infer<typeof landingPageSchema>;
export type LandingSection = LandingPageData["sections"][number];
export type LandingSectionItem = LandingSection["data"]["items"][number];
export type LandingFont = LandingPageData["theme"]["font"];

type LandingPageRefineContext = {
  addIssue: (issue: {
    code: "custom";
    message: string;
    path: (string | number)[];
  }) => void;
};

function refineContactSection(
  page: LandingPageData,
  context: LandingPageRefineContext,
) {
  const contactIndex = page.sections.findIndex(
    (section) => section.type === "contact",
  );
  if (contactIndex === -1) {
    context.addIssue({
      code: "custom",
      message: "Organizer & contact section is required",
      path: ["sections"],
    });
    return;
  }

  const contactData = page.sections[contactIndex].data;
  if (!contactData.organizerName.trim()) {
    context.addIssue({
      code: "custom",
      message: "Enter an organizer name",
      path: ["sections", contactIndex, "data", "organizerName"],
    });
  }
  if (!contactData.email?.trim() && !contactData.phone.trim()) {
    context.addIssue({
      code: "custom",
      message: "Enter a contact email or phone number",
      path: ["sections", contactIndex, "data", "email"],
    });
    context.addIssue({
      code: "custom",
      message: "Enter a contact email or phone number",
      path: ["sections", contactIndex, "data", "phone"],
    });
  }
}

function refineOfflineVenueSection(
  page: LandingPageData,
  context: LandingPageRefineContext,
) {
  const venueIndex = page.sections.findIndex(
    (section) => section.type === "venue",
  );
  if (venueIndex === -1) {
    context.addIssue({
      code: "custom",
      message: "Add a Venue details section for this in-person event",
      path: ["sections"],
    });
    return;
  }

  const venueData = page.sections[venueIndex].data;
  if (!venueData.content.trim()) {
    context.addIssue({
      code: "custom",
      message: "Enter venue details for this in-person event",
      path: ["sections", venueIndex, "data", "content"],
    });
  }
  if (!venueData.linkUrl?.trim()) {
    context.addIssue({
      code: "custom",
      message: "Enter a map or directions URL for this in-person event",
      path: ["sections", venueIndex, "data", "linkUrl"],
    });
  }
}

/** Builds the landing-page validation schema used when saving from the builder. */
export function createLandingPageSaveSchema(eventMode: "ONLINE" | "OFFLINE") {
  return landingPageSchema.superRefine((page, context) => {
    refineContactSection(page, context);
    if (eventMode === "OFFLINE") {
      refineOfflineVenueSection(page, context);
    }
  });
}

export type LandingEventData = {
  id?: string;
  name: string;
  slug?: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: "ONLINE" | "OFFLINE";
  venue: string;
  meetingLink: string;
  bannerUrl: string;
  logoUrl: string;
  galleryImages: string[];
  promotionalVideoUrl: string;
  remainingSeats?: number | null;
};

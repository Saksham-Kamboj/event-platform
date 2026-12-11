import {
  landingPageSchema,
  landingSectionLabels,
  type LandingSection,
  type LandingSectionType,
} from "@/lib/validations/landing-page";

export type LandingContactDefaults = {
  organizerName?: string;
  email?: string;
  phone?: string;
};

/** Creates the default landing section record or value required by this feature. */
export function createDefaultLandingSection(
  type: LandingSectionType,
  content = "",
): LandingSection {
  return {
    id: `${type}-${crypto.randomUUID()}`,
    type,
    visible: true,
    data: {
      title: landingSectionLabels[type],
      content,
      phone: "",
      organizerName: "",
      items: [],
    },
  };
}

/** Creates the default landing page record or value required by this feature. */
export function createDefaultLandingPage(
  contactDefaults?: LandingContactDefaults,
) {
  const contactSection = createDefaultLandingSection("contact");
  contactSection.data.organizerName = contactDefaults?.organizerName ?? "";
  contactSection.data.email = contactDefaults?.email ?? "";
  contactSection.data.phone = contactDefaults?.phone ?? "";

  return landingPageSchema.parse({
    template: "classic",
    theme: { primary: "#4f46e5", font: "Geist" },
    headline: "",
    subheading: "",
    sections: [
      contactSection,
      createDefaultLandingSection("about"),
      createDefaultLandingSection("venue"),
    ],
  });
}

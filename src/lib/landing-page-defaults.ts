import {
  landingPageSchema,
  landingSectionLabels,
  type LandingSection,
  type LandingSectionType,
} from "@/lib/validations/landing-page";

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
export function createDefaultLandingPage() {
  return landingPageSchema.parse({
    template: "classic",
    theme: { primary: "#4f46e5", font: "Geist" },
    headline: "",
    subheading: "",
    sections: [
      createDefaultLandingSection("contact"),
      createDefaultLandingSection("about"),
      createDefaultLandingSection("venue"),
    ],
  });
}

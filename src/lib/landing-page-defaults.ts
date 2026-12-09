import {
  landingPageSchema,
  landingSectionLabels,
  type LandingSection,
  type LandingSectionType,
} from "@/lib/validations/landing-page";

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
      items: [],
    },
  };
}

export function createDefaultLandingPage(event: {
  name: string;
  description: string;
  venue?: string;
  bannerUrl?: string;
}) {
  return landingPageSchema.parse({
    template: "classic",
    theme: { primary: "#4f46e5", font: "Geist" },
    headline: event.name,
    subheading: event.description,
    heroImageUrl: event.bannerUrl ?? "",
    sections: [
      createDefaultLandingSection("about", event.description),
      createDefaultLandingSection("schedule"),
      createDefaultLandingSection("venue", event.venue ?? ""),
    ],
  });
}

import type { EventSection } from "@/lib/routes";

export type EventSetupStep =
  "details" | "media" | "tickets" | "form" | "landing" | "review" | "publish";

export type EventSetupStepStatus = "pending" | "completed";

export type EventSetupProgress = Record<EventSetupStep, EventSetupStepStatus>;

type WorkspaceItem = {
  section: EventSection;
  title: string;
  creationStep?: {
    id: EventSetupStep;
    label: string;
  };
};

export const eventWorkspaceSequence = [
  { section: "overview", title: "Event overview" },
  {
    section: "details",
    title: "Details",
    creationStep: { id: "details", label: "Details" },
  },
  {
    section: "media",
    title: "Media",
    creationStep: { id: "media", label: "Media" },
  },
  {
    section: "tickets",
    title: "Tickets",
    creationStep: { id: "tickets", label: "Tickets" },
  },
  {
    section: "form",
    title: "Registration form",
    creationStep: { id: "form", label: "Registration form" },
  },
  {
    section: "builder",
    title: "Landing page",
    creationStep: { id: "landing", label: "Landing page" },
  },
  {
    section: "review",
    title: "Final review",
    creationStep: { id: "review", label: "Review" },
  },
  { section: "participants", title: "Participants" },
  {
    section: "settings",
    title: "Settings",
    creationStep: { id: "publish", label: "Publish" },
  },
] as const satisfies readonly WorkspaceItem[];

type EventCreationStep = {
  id: EventSetupStep;
  label: string;
  route?: EventSection;
};

export const eventCreationSequence: EventCreationStep[] = [
  ...eventWorkspaceSequence.flatMap((item) =>
    "creationStep" in item
      ? [{ ...item.creationStep, route: item.section }]
      : [],
  ),
];

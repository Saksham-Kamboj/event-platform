import { getFutureIstDateString } from "./helpers";

export type TestEventScenarioData = {
  runId: string;
  eventName: string;
  category: string;
  description: string;
  eventDate: string;
  startTime: string;
  startPeriod: "AM" | "PM";
  endTime: string;
  endPeriod: "AM" | "PM";
  maxRegistrations: string;
  regStartDate: string;
  regStartTime: string;
  regStartPeriod: "AM" | "PM";
  regEndDate: string;
  regEndTime: string;
  regEndPeriod: "AM" | "PM";
  promoVideoUrl: string;
  ticketName: string;
  ticketQuantity: string;
  ticketDescription: string;
  customFieldLabel: string;
  landingHeadline: string;
  landingSubheading: string;
  venueDetails: string;
  venueMapUrl: string;
  participant: {
    name: string;
    email: string;
    phone: string;
    company: string;
  };
};

/** Generates unique, collision-free test data for one E2E run or module spec. */
export function buildTestEventData(prefix = "E2E"): TestEventScenarioData {
  const runId = `${prefix}-${Date.now().toString(36)}`;
  return {
    runId,
    eventName: `${prefix} Tech Summit ${runId}`,
    category: "Technology",
    description:
      "End-to-end automated verification event covering creation, tickets, form builder, landing page, publishing, and attendee registration.",
    eventDate: getFutureIstDateString(45),
    startTime: "10:00",
    startPeriod: "AM",
    endTime: "05:00",
    endPeriod: "PM",
    maxRegistrations: "150",
    regStartDate: getFutureIstDateString(-1),
    regStartTime: "09:00",
    regStartPeriod: "AM",
    regEndDate: getFutureIstDateString(40),
    regEndTime: "06:00",
    regEndPeriod: "PM",
    promoVideoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    ticketName: "VIP Pass",
    ticketQuantity: "40",
    ticketDescription: "Priority seating and workshop access.",
    customFieldLabel: "Organization or College",
    landingHeadline: `${prefix} Innovation Summit`,
    landingSubheading: "Verified end-to-end event landing experience.",
    venueDetails: "India Expo Centre & Mart, Greater Noida, Uttar Pradesh",
    venueMapUrl:
      "https://maps.google.com/?q=India+Expo+Centre+%26+Mart+Greater+Noida",
    participant: {
      name: `Aarav Tester ${runId}`,
      email: `participant.${runId.toLowerCase()}@example.com`,
      phone: "+91 98765 43210",
      company: "Gatherly QA Labs",
    },
  };
}

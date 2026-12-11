/** Centralized cache tags for tagged read caching and mutation invalidation. */
export const cacheTags = {
  publishedEvents: "published-events",
  adminSummary: "admin-summary",
  orgEvents: (organizationId: string) => `org-events-${organizationId}`,
  orgDashboard: (organizationId: string) => `org-dashboard-${organizationId}`,
  eventOverview: (eventId: string) => `event-overview-${eventId}`,
  publicEventLanding: (slug: string) => `public-landing-${slug}`,
} as const;

export type EventSection =
  | "overview"
  | "details"
  | "media"
  | "tickets"
  | "form"
  | "builder"
  | "review"
  | "participants"
  | "settings";

/** Encodes a dynamic URL segment for safe use in a route path. */
function encodePathSegment(value: string) {
  return encodeURIComponent(value);
}

/** Builds the dashboard route for an individual event. */
function dashboardEventDetail(eventId: string) {
  return `/dashboard/events/${encodePathSegment(eventId)}`;
}

const adminEventsPath = "/dashboard/admin/events";
const adminOrganizationsPath = "/dashboard/admin/organizations";

export const routes = {
  home: "/",
  auth: {
    login: "/login",
    loginCreated: "/login?created=1",
    register: "/register",
    adminLogin: "/admin/login",
    forgotPassword: "/forgot-password",
    resetPassword: "/reset-password",
  },
  dashboard: {
    home: "/dashboard",
    profile: "/dashboard/profile",
    events: {
      base: "/dashboard/events",
      list: "/dashboard/events",
      create: "/dashboard/events/new",
      detail: dashboardEventDetail,
      /** Builds a dashboard route for one section of an event. */
      section: (eventId: string, section: EventSection) =>
        `${dashboardEventDetail(eventId)}/${section}`,
      /** Builds the dashboard route for an event's participant list. */
      participants: (eventId: string, query?: string) => {
        const path = `${dashboardEventDetail(eventId)}/participants`;
        return query ? `${path}?${query}` : path;
      },
      /** Builds the dashboard route for one participant's registration details. */
      participant: (eventId: string, registrationId: string) =>
        `${dashboardEventDetail(eventId)}/participants/${encodePathSegment(registrationId)}`,
    },
    admin: {
      home: "/dashboard/admin",
      organizations: adminOrganizationsPath,
      /** Builds the administrator route for organization management. */
      organizationsPage: (page: number) =>
        page > 1
          ? `${adminOrganizationsPath}?page=${page}`
          : adminOrganizationsPath,
      events: adminEventsPath,
      /** Builds the administrator route for event management. */
      eventsPage: (page: number) =>
        page > 1 ? `${adminEventsPath}?page=${page}` : adminEventsPath,
    },
  },
  public: {
    /** Builds the public event page URL from its slug. */
    event: (slug: string) => `/event/${encodePathSegment(slug)}`,
    /** Builds the registration success URL from event and ticket codes. */
    registrationSuccess: (slug: string, code: string) =>
      `/event/${encodePathSegment(slug)}/success/${encodePathSegment(code)}`,
  },
  api: {
    upload: "/api/upload",
    /** Builds the participant export API URL for an event. */
    participantExport: (eventId: string) =>
      `/api/events/${encodePathSegment(eventId)}/participants/export`,
    /** Builds the private file-download API URL for a participant response. */
    participantFile: (
      eventId: string,
      registrationId: string,
      fieldKey: string,
    ) =>
      `/api/events/${encodePathSegment(eventId)}/participants/${encodePathSegment(registrationId)}/files/${encodePathSegment(fieldKey)}`,
  },
} as const;

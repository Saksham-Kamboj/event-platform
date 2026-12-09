export type EventSection =
  | "overview"
  | "details"
  | "media"
  | "tickets"
  | "form"
  | "builder"
  | "participants"
  | "settings";

function encodePathSegment(value: string) {
  return encodeURIComponent(value);
}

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
      section: (eventId: string, section: EventSection) =>
        `${dashboardEventDetail(eventId)}/${section}`,
      participants: (eventId: string, query?: string) => {
        const path = `${dashboardEventDetail(eventId)}/participants`;
        return query ? `${path}?${query}` : path;
      },
      participant: (eventId: string, registrationId: string) =>
        `${dashboardEventDetail(eventId)}/participants/${encodePathSegment(registrationId)}`,
    },
    admin: {
      home: "/dashboard/admin",
      organizations: adminOrganizationsPath,
      organizationsPage: (page: number) =>
        page > 1
          ? `${adminOrganizationsPath}?page=${page}`
          : adminOrganizationsPath,
      events: adminEventsPath,
      eventsPage: (page: number) =>
        page > 1 ? `${adminEventsPath}?page=${page}` : adminEventsPath,
    },
  },
  public: {
    event: (slug: string) => `/event/${encodePathSegment(slug)}`,
    registrationSuccess: (slug: string, code: string) =>
      `/event/${encodePathSegment(slug)}/success/${encodePathSegment(code)}`,
  },
  api: {
    upload: "/api/upload",
    participantExport: (eventId: string) =>
      `/api/events/${encodePathSegment(eventId)}/participants/export`,
    participantFile: (
      eventId: string,
      registrationId: string,
      fieldKey: string,
    ) =>
      `/api/events/${encodePathSegment(eventId)}/participants/${encodePathSegment(registrationId)}/files/${encodePathSegment(fieldKey)}`,
  },
} as const;

import { routes } from "@/lib/routes";

export type AppRole = "ORG" | "ADMIN";

/** Returns the dashboard home route associated with an application role. */
export function isAppRole(value: unknown): value is AppRole {
  return value === "ORG" || value === "ADMIN";
}

/** Returns the role home value or record to its caller. */
export function getRoleHome(role: AppRole) {
  return role === "ADMIN" ? routes.dashboard.admin.home : routes.dashboard.home;
}

/** Checks whether a path is within the requested route section. */
function isWithinRoute(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

/** Applies the authorization rules for the dashboard path resource. */
export function authorizeDashboardPath(
  role: AppRole | undefined,
  pathname: string,
  isAuthenticated: boolean,
) {
  if (!isAuthenticated || !isAppRole(role)) {
    return { allowed: false as const, redirectTo: routes.auth.login };
  }

  if (pathname === routes.dashboard.home) {
    return role === "ADMIN"
      ? { allowed: false as const, redirectTo: routes.dashboard.admin.home }
      : { allowed: true as const };
  }

  if (pathname === routes.dashboard.profile) {
    return { allowed: true as const };
  }

  if (isWithinRoute(pathname, routes.dashboard.admin.home)) {
    return role === "ADMIN"
      ? { allowed: true as const }
      : { allowed: false as const, redirectTo: getRoleHome(role) };
  }

  if (isWithinRoute(pathname, routes.dashboard.events.base)) {
    return role === "ORG"
      ? { allowed: true as const }
      : { allowed: false as const, redirectTo: getRoleHome(role) };
  }

  return { allowed: false as const, redirectTo: getRoleHome(role) };
}

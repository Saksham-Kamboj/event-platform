import { auth } from "@/auth";
import { authorizeDashboardPath, getRoleHome, isAppRole } from "@/lib/rbac";
import { routes } from "@/lib/routes";

export default auth((request) => {
  const user = request.auth?.user;
  const path = request.nextUrl.pathname;
  if (path === routes.auth.adminLogin) {
    return Response.redirect(new URL(routes.auth.login, request.nextUrl));
  }

  const isDashboardPath =
    path === routes.dashboard.home ||
    path.startsWith(`${routes.dashboard.home}/`);
  const isAuthenticatedAccount = Boolean(user?.orgId) && isAppRole(user?.role);

  if (isDashboardPath) {
    const decision = authorizeDashboardPath(
      user?.role,
      path,
      isAuthenticatedAccount,
    );
    if (!decision.allowed) {
      return Response.redirect(new URL(decision.redirectTo, request.nextUrl));
    }
  }

  if (
    (path === routes.auth.login || path === routes.auth.register) &&
    user?.orgId &&
    isAppRole(user.role)
  )
    return Response.redirect(new URL(getRoleHome(user.role), request.nextUrl));
});

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register", "/admin/login"],
};

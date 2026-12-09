import { auth } from "@/auth";

export default auth((request) => {
  const user = request.auth?.user;
  const isLoggedIn = !!user?.orgId;
  const destination =
    user?.role === "ADMIN" ? "/dashboard/admin" : "/dashboard";
  const path = request.nextUrl.pathname;
  if (path.startsWith("/dashboard") && !isLoggedIn)
    return Response.redirect(new URL("/login", request.nextUrl));
  if (
    (path === "/login" || path === "/register" || path === "/admin/login") &&
    isLoggedIn
  )
    return Response.redirect(new URL(destination, request.nextUrl));
});

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register", "/admin/login"],
};

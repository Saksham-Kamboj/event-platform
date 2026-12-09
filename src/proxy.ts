import { auth } from "@/auth";

export default auth((request) => {
  const isLoggedIn = !!request.auth?.user?.orgId;
  const path = request.nextUrl.pathname;
  if (path.startsWith("/dashboard") && !isLoggedIn)
    return Response.redirect(new URL("/login", request.nextUrl));
  if ((path === "/login" || path === "/register") && isLoggedIn)
    return Response.redirect(new URL("/dashboard", request.nextUrl));
});

export const config = { matcher: ["/dashboard/:path*", "/login", "/register"] };

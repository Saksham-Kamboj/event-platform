import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { OrganizationModel } from "@/models/organization";
import { loginSchema } from "@/lib/validations/auth";
import { routes } from "@/lib/routes";
import {
  applyActiveAccountToSession,
  isSessionVersionCurrent,
} from "@/server/authorization-scope";
import { checkRateLimit, getClientIp } from "@/server/rate-limit";

/** How often signed-in sessions re-check the org row in MongoDB. */
const SESSION_REVALIDATE_MS = 5 * 60 * 1000;

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: routes.auth.login },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      /** Applies the authorization rules for the authorize resource. */
      async authorize(raw, request) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const ip = getClientIp(request.headers);
        const [ipLimit, credentialLimit] = await Promise.all([
          checkRateLimit({
            scope: "login-ip",
            identity: ip,
            limit: 30,
            windowSeconds: 15 * 60,
          }),
          checkRateLimit({
            scope: "login-credential",
            identity: `${ip}:${parsed.data.email}`,
            limit: 8,
            windowSeconds: 15 * 60,
          }),
        ]);
        if (!ipLimit.allowed || !credentialLimit.allowed) return null;
        await connectDB();
        const user = await OrganizationModel.findOne({
          email: parsed.data.email,
        }).select("+passwordHash +sessionVersion");
        if (!user?.isActive) return null;
        const valid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );
        if (!valid) return null;
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          sessionVersion: user.sessionVersion ?? 0,
          logoUrl: user.logoUrl ?? null,
        };
      },
    }),
  ],
  callbacks: {
    /**
     * Keeps org profile claims on the JWT and only hits MongoDB on login
     * or when the revalidation window expires — not on every auth() call.
     */
    async jwt({ token, user }) {
      if (user) {
        token.orgId = user.id;
        token.role = user.role;
        token.sessionVersion = user.sessionVersion ?? 0;
        token.name = user.name;
        token.email = user.email;
        token.logoUrl = user.logoUrl ?? null;
        token.revalidatedAt = Date.now();
        return token;
      }

      if (!token.orgId) return token;

      const revalidatedAt =
        typeof token.revalidatedAt === "number" ? token.revalidatedAt : 0;
      if (Date.now() - revalidatedAt < SESSION_REVALIDATE_MS) {
        return token;
      }

      await connectDB();
      const organization = await OrganizationModel.findById(token.orgId)
        .select("name email logoUrl role isActive sessionVersion")
        .lean();

      token.revalidatedAt = Date.now();

      if (
        !organization ||
        !organization.isActive ||
        (organization.role !== "ORG" && organization.role !== "ADMIN") ||
        !isSessionVersionCurrent(
          typeof token.sessionVersion === "number"
            ? token.sessionVersion
            : undefined,
          organization.sessionVersion,
        )
      ) {
        token.orgId = undefined;
        token.role = undefined;
        token.sessionVersion = undefined;
        token.name = null;
        token.email = null;
        token.logoUrl = null;
        return token;
      }

      token.name = organization.name;
      token.email = organization.email;
      token.logoUrl = organization.logoUrl ?? null;
      token.role = organization.role;
      token.sessionVersion = organization.sessionVersion ?? 0;
      return token;
    },
    /** Copies JWT claims onto the session without opening a DB connection. */
    session({ session, token }) {
      if (!session.user) return session;

      const orgId = typeof token.orgId === "string" ? token.orgId : undefined;
      const role =
        token.role === "ORG" || token.role === "ADMIN" ? token.role : undefined;
      const logoUrl = typeof token.logoUrl === "string" ? token.logoUrl : null;

      return applyActiveAccountToSession(
        session,
        orgId && role
          ? {
              id: orgId,
              name: typeof token.name === "string" ? token.name : "",
              email: typeof token.email === "string" ? token.email : "",
              role,
              isActive: true,
              logoUrl,
            }
          : null,
      );
    },
  },
});

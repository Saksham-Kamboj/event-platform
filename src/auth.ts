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
        };
      },
    }),
  ],
  callbacks: {
    /** Copies the authenticated user claims into the JWT used by later requests. */
    jwt({ token, user }) {
      if (user) {
        token.orgId = user.id;
        token.role = user.role;
        token.sessionVersion = user.sessionVersion ?? 0;
      }
      return token;
    },
    /** Exposes the authenticated JWT claims on the application session. */
    async session({ session, token }) {
      if (!session.user) return session;

      if (token.orgId) {
        await connectDB();
        const organization = await OrganizationModel.findById(token.orgId)
          .select("name email logoUrl role isActive sessionVersion")
          .lean();
        if (
          organization &&
          !isSessionVersionCurrent(
            typeof token.sessionVersion === "number"
              ? token.sessionVersion
              : undefined,
            organization.sessionVersion,
          )
        ) {
          return applyActiveAccountToSession(session, null);
        }
        return applyActiveAccountToSession(
          session,
          organization &&
            (organization.role === "ORG" || organization.role === "ADMIN")
            ? {
                id: organization._id.toString(),
                name: organization.name,
                email: organization.email,
                role: organization.role,
                isActive: organization.isActive,
                logoUrl: organization.logoUrl,
              }
            : null,
        );
      }

      return applyActiveAccountToSession(session, null);
    },
  },
});

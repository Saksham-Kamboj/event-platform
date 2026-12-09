import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { OrganizationModel } from "@/models/organization";
import { loginSchema } from "@/lib/validations/auth";
import { routes } from "@/lib/routes";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: routes.auth.login },
  providers: (["ORG", "ADMIN"] as const).map((role) =>
    Credentials({
      id: role === "ADMIN" ? "admin-credentials" : "credentials",
      name: role === "ADMIN" ? "Platform administrator" : "Organization",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        await connectDB();
        const user = await OrganizationModel.findOne({
          email: parsed.data.email,
        }).select("+passwordHash");
        if (!user || !user.isActive || user.role !== role) return null;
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
        };
      },
    }),
  ),
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.orgId = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.orgId) {
        await connectDB();
        const organization = await OrganizationModel.findById(token.orgId)
          .select("role isActive")
          .lean();
        if (
          organization?.isActive &&
          (organization.role === "ORG" || organization.role === "ADMIN")
        ) {
          session.user.orgId = organization._id.toString();
          session.user.role = organization.role;
        }
      }
      return session;
    },
  },
});

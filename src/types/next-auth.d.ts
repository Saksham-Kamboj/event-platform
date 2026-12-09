import "next-auth";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    role?: "ORG" | "ADMIN";
  }
  interface Session {
    user: {
      orgId?: string;
      role?: "ORG" | "ADMIN";
      logoUrl?: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    orgId?: string;
    role?: "ORG" | "ADMIN";
  }
}

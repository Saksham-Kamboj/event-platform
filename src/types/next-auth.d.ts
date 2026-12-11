import "next-auth";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    role?: "ORG" | "ADMIN";
    sessionVersion?: number;
    logoUrl?: string | null;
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
    sessionVersion?: number;
    logoUrl?: string | null;
    /** Epoch ms of the last DB revalidation for this token. */
    revalidatedAt?: number;
  }
}

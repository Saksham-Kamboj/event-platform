type SessionUser =
  | {
      role?: string;
      orgId?: string | null;
      name?: string | null;
    }
  | null
  | undefined;

type AccountForSession = {
  id: string;
  name: string;
  email: string;
  role: "ORG" | "ADMIN";
  isActive: boolean;
  logoUrl?: string | null;
} | null;

type MutableSession = {
  user?: {
    orgId?: string;
    role?: "ORG" | "ADMIN";
    logoUrl?: string | null;
    name?: string | null;
    email?: string | null;
  };
};

/** Applies the active account to session rules to the supplied value. */
export function applyActiveAccountToSession<T extends MutableSession>(
  session: T,
  account: AccountForSession,
) {
  if (!session.user) return session;

  if (!account?.isActive) {
    session.user.orgId = undefined;
    session.user.role = undefined;
    session.user.logoUrl = null;
    session.user.name = null;
    session.user.email = null;
    return session;
  }

  session.user.orgId = account.id;
  session.user.role = account.role;
  session.user.name = account.name;
  session.user.email = account.email;
  session.user.logoUrl = account.logoUrl ?? null;
  return session;
}

/** Applies active-account and organization membership constraints to a session user. */
export function organizationScope(user: SessionUser) {
  if (user?.role !== "ORG" || !user.orgId) return null;
  return { organizationId: user.orgId, name: user.name ?? null };
}

/** Returns administrator access only for an active administrator session user. */
export function administratorScope(user: SessionUser) {
  if (user?.role !== "ADMIN" || !user.orgId) return null;
  return { administratorId: user.orgId };
}

/** Checks whether a session version still matches the user's current version. */
export function isSessionVersionCurrent(
  tokenVersion: number | undefined,
  accountVersion: number | undefined,
) {
  return (tokenVersion ?? 0) === (accountVersion ?? 0);
}

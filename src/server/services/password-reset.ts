import { createHash, randomBytes } from "node:crypto";

export const passwordResetLifetimeMs = 30 * 60 * 1000;
export const passwordResetResponse =
  "If an account exists for that email, reset instructions have been sent.";

export type PasswordResetAccount = {
  id: string;
  name: string;
  email: string;
};

export type PasswordResetStore = {
  findActiveAccount(email: string): Promise<PasswordResetAccount | null>;
  saveToken(
    accountId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<boolean>;
  clearToken(tokenHash: string): Promise<void>;
  consumeToken(
    tokenHash: string,
    passwordHash: string,
    now: Date,
  ): Promise<boolean>;
};

/** Creates a one-way hash of a password-reset token for secure storage. */
export function hashPasswordResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Requests the password reset operation from its service. */
export async function requestPasswordReset(
  email: string,
  store: PasswordResetStore,
  sendEmail: (account: PasswordResetAccount, token: string) => Promise<void>,
  now = new Date(),
) {
  const account = await store.findActiveAccount(email);
  if (!account) return { message: passwordResetResponse };

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashPasswordResetToken(token);
  const saved = await store.saveToken(
    account.id,
    tokenHash,
    new Date(now.getTime() + passwordResetLifetimeMs),
  );
  if (!saved) return { message: passwordResetResponse };

  try {
    await sendEmail(account, token);
  } catch (error) {
    await store.clearToken(tokenHash).catch(() => undefined);
    throw error;
  }
  return { message: passwordResetResponse };
}

/** Completes the password reset workflow after its required checks pass. */
export async function completePasswordReset(
  token: string,
  passwordHash: string,
  store: PasswordResetStore,
  now = new Date(),
) {
  return store.consumeToken(hashPasswordResetToken(token), passwordHash, now);
}

"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { isAppRole } from "@/lib/rbac";
import { routes } from "@/lib/routes";
import {
  passwordResetRequestSchema,
  passwordResetSchema,
} from "@/lib/validations/auth";
import { collectFieldErrors } from "@/lib/validations/errors";
import { OrganizationModel } from "@/models/organization";
import { checkRateLimit, getClientIp } from "@/server/rate-limit";
import {
  completePasswordReset,
  passwordResetResponse,
  requestPasswordReset as createPasswordResetRequest,
  type PasswordResetStore,
} from "@/server/services/password-reset";
import { sendPasswordResetEmail } from "@/lib/email";

const passwordResetStore: PasswordResetStore = {
  /** Finds the active account record matching the supplied criteria. */
  async findActiveAccount(email) {
    const account = await OrganizationModel.findOne({
      email,
      isActive: true,
      role: { $in: ["ORG", "ADMIN"] },
    })
      .select("_id name email")
      .lean();
    return account
      ? { id: account._id.toString(), name: account.name, email: account.email }
      : null;
  },
  /** Validates and saves the token data. */
  async saveToken(accountId, tokenHash, expiresAt) {
    const result = await OrganizationModel.updateOne(
      { _id: accountId, isActive: true, role: { $in: ["ORG", "ADMIN"] } },
      {
        $set: {
          passwordResetTokenHash: tokenHash,
          passwordResetExpiresAt: expiresAt,
        },
      },
    );
    return result.modifiedCount === 1;
  },
  /** Clears the token value from the current state. */
  async clearToken(tokenHash) {
    await OrganizationModel.updateOne(
      { passwordResetTokenHash: tokenHash },
      { $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 } },
    );
  },
  /** Consumes a reset token once and returns its associated account. */
  async consumeToken(tokenHash, passwordHash, now) {
    const account = await OrganizationModel.findOneAndUpdate(
      {
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { $gt: now },
        isActive: true,
        role: { $in: ["ORG", "ADMIN"] },
      },
      {
        $set: { passwordHash },
        $inc: { sessionVersion: 1 },
        $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 },
      },
      { returnDocument: "after", runValidators: true },
    )
      .select("_id")
      .lean();
    return Boolean(account);
  },
};

/** Builds the generic response used to avoid revealing account existence. */
function genericRequestResult() {
  return { ok: true as const, message: passwordResetResponse };
}

/** Builds a failed action result with the supplied error message. */
function errorResult(error: string, fieldErrors?: Record<string, string>) {
  return fieldErrors
    ? { ok: false as const, error, fieldErrors }
    : { ok: false as const, error };
}

/** Enforces reset rate limits and emails a token-based reset link for an email. */
async function issuePasswordResetForEmail(email: string) {
  const ip = getClientIp(await headers());
  const [ipLimit, emailLimit] = await Promise.all([
    checkRateLimit({
      scope: "password-reset-ip",
      identity: ip,
      limit: 5,
      windowSeconds: 60 * 60,
    }),
    checkRateLimit({
      scope: "password-reset-email",
      identity: email,
      limit: 3,
      windowSeconds: 60 * 60,
    }),
  ]);
  if (!ipLimit.allowed || !emailLimit.allowed) {
    return errorResult(
      "Too many reset requests. Please wait before trying again.",
    );
  }

  await connectDB();
  const environment = getServerEnv();
  await createPasswordResetRequest(
    email,
    passwordResetStore,
    async (account, token) => {
      if (!environment.AUTH_URL) throw new Error("AUTH_URL is not configured");
      const resetUrl = new URL(routes.auth.resetPassword, environment.AUTH_URL);
      resetUrl.searchParams.set("token", token);
      await sendPasswordResetEmail({
        email: account.email,
        name: account.name,
        resetUrl: resetUrl.toString(),
      });
    },
  );
  return genericRequestResult();
}

/** Requests the password reset operation from its service. */
export async function requestPasswordReset(formData: FormData) {
  const parsed = passwordResetRequestSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return errorResult(
      "Enter a valid email address.",
      collectFieldErrors(parsed.error.issues),
    );
  }

  try {
    return await issuePasswordResetForEmail(parsed.data.email);
  } catch (error) {
    console.error(
      "Password reset request failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return errorResult(
      "We couldn't process your request right now. Please try again later.",
    );
  }
}

/** Sends a password-reset link to the signed-in account's registered email. */
export async function requestProfilePasswordReset() {
  const session = await auth();
  const accountId = session?.user?.orgId;
  const role = session?.user?.role;
  if (!accountId || !isAppRole(role)) {
    return errorResult("Sign in to change your password.");
  }

  try {
    await connectDB();
    const account = await OrganizationModel.findOne({
      _id: accountId,
      isActive: true,
      role: { $in: ["ORG", "ADMIN"] },
    })
      .select("email")
      .lean();
    if (!account?.email) {
      return errorResult("We couldn't find an active email for your account.");
    }

    const result = await issuePasswordResetForEmail(account.email);
    if (!result.ok) return result;
    return {
      ok: true as const,
      message:
        "Password reset instructions have been sent to your registered email.",
    };
  } catch (error) {
    console.error(
      "Profile password reset request failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return errorResult(
      "We couldn't send reset instructions right now. Please try again later.",
    );
  }
}

/** Resets the password state to its initial value. */
export async function resetPassword(formData: FormData) {
  const parsed = passwordResetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return errorResult(
      parsed.error.issues[0]?.message ?? "Check your password details.",
      collectFieldErrors(parsed.error.issues),
    );
  }

  try {
    const ip = getClientIp(await headers());
    const limit = await checkRateLimit({
      scope: "password-reset-complete",
      identity: ip,
      limit: 20,
      windowSeconds: 15 * 60,
    });
    if (!limit.allowed) {
      return errorResult("Too many attempts. Try again later.");
    }

    await connectDB();
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const updated = await completePasswordReset(
      parsed.data.token,
      passwordHash,
      passwordResetStore,
    );
    if (!updated) {
      return errorResult(
        "This reset link is invalid or has expired. Request a new one.",
      );
    }
    return { ok: true as const };
  } catch (error) {
    console.error(
      "Password reset failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return errorResult(
      "Could not reset your password. Request a new link and try again.",
    );
  }
}

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  completePasswordReset,
  hashPasswordResetToken,
  passwordResetLifetimeMs,
  passwordResetResponse,
  requestPasswordReset,
  type PasswordResetAccount,
  type PasswordResetStore,
} from "@/server/services/password-reset";

const account: PasswordResetAccount = {
  id: "account-1",
  name: "Organizer",
  email: "organizer@example.com",
};
const now = new Date("2026-12-09T12:00:00.000Z");

function createStore(activeAccount: PasswordResetAccount | null = account) {
  const state: {
    account: PasswordResetAccount | null;
    tokenHash?: string;
    expiresAt?: Date;
    passwordHash?: string;
  } = { account: activeAccount };

  const store: PasswordResetStore = {
    async findActiveAccount(email) {
      return state.account?.email === email ? state.account : null;
    },
    async saveToken(accountId, tokenHash, expiresAt) {
      if (state.account?.id !== accountId) return false;
      state.tokenHash = tokenHash;
      state.expiresAt = expiresAt;
      return true;
    },
    async clearToken(tokenHash) {
      if (state.tokenHash === tokenHash) {
        delete state.tokenHash;
        delete state.expiresAt;
      }
    },
    async consumeToken(tokenHash, passwordHash, at) {
      if (
        !state.account ||
        state.tokenHash !== tokenHash ||
        !state.expiresAt ||
        state.expiresAt <= at
      ) {
        return false;
      }
      state.passwordHash = passwordHash;
      delete state.tokenHash;
      delete state.expiresAt;
      return true;
    },
  };
  return { state, store };
}

async function issueTestToken() {
  const { state, store } = createStore();
  let token = "";
  await requestPasswordReset(
    account.email,
    store,
    async (_account, issuedToken) => {
      token = issuedToken;
    },
    now,
  );
  return { state, store, token };
}

test("reset request stores only a hash and sets a 30 minute expiry", async () => {
  const { state, store } = createStore();
  let token = "";
  const result = await requestPasswordReset(
    account.email,
    store,
    async (_account, issuedToken) => {
      token = issuedToken;
    },
    now,
  );

  assert.deepEqual(result, { message: passwordResetResponse });
  assert.ok(token);
  assert.equal(state.tokenHash, hashPasswordResetToken(token));
  assert.notEqual(state.tokenHash, token);
  assert.equal(
    state.expiresAt?.getTime(),
    now.getTime() + passwordResetLifetimeMs,
  );
});

test("unknown and known email requests return the same generic response", async () => {
  const sendEmail = async () => undefined;
  const known = await requestPasswordReset(
    account.email,
    createStore().store,
    sendEmail,
    now,
  );
  const unknown = await requestPasswordReset(
    "missing@example.com",
    createStore(null).store,
    sendEmail,
    now,
  );

  assert.deepEqual(known, unknown);
  assert.equal(known.message, passwordResetResponse);
});

test("expired reset tokens are rejected", async () => {
  const { store, token } = await issueTestToken();
  const expired = new Date(now.getTime() + passwordResetLifetimeMs);
  const changed = await completePasswordReset(
    token,
    "new-hash",
    store,
    expired,
  );
  assert.equal(changed, false);
});

test("invalid reset tokens are rejected", async () => {
  const { store } = await issueTestToken();
  assert.equal(
    await completePasswordReset("a".repeat(64), "new-hash", store, now),
    false,
  );
});

test("a valid token resets the password once and cannot be reused", async () => {
  const { state, store, token } = await issueTestToken();
  assert.equal(
    await completePasswordReset(token, "new-hash", store, now),
    true,
  );
  assert.equal(state.passwordHash, "new-hash");
  assert.equal(
    await completePasswordReset(token, "another-hash", store, now),
    false,
  );
});

test("email delivery failure clears the newly issued token", async () => {
  const { state, store } = createStore();
  await assert.rejects(
    requestPasswordReset(
      account.email,
      store,
      async () => {
        throw new Error("provider failure");
      },
      now,
    ),
  );
  assert.equal(state.tokenHash, undefined);
  assert.equal(state.expiresAt, undefined);
});

# Authentication and account workflow

## What this workflow is

This workflow creates organization accounts, authenticates organizations and platform administrators, supports password recovery, enforces role-scoped dashboard access, and lets a signed-in account edit its profile.

## Purpose

It provides entry and account-management paths while ensuring organization data access is derived from the authenticated session. Roles are `ORG` and `ADMIN`; both use the `/login` page.

## Features and roles

- Organization signup with name, email, phone, password, description, and optional logo.
- Credentials login/logout with bcrypt password comparison and JWT-backed Auth.js sessions.
- Forgot/reset password by email when SMTP is configured, plus password change from Profile for both `ORG` and `ADMIN` accounts via the same reset-link flow.
- Profile edits for the signed-in account, with optional logo replacement.
- Organization and administrator dashboard route gating.

Organization users self-register. Platform administrators are seeded from environment configuration. Public users do not need accounts to register for an event.

## Entry points and dependencies

| Entry                                                                                                                                             | Role and purpose                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `src/app/(auth)/register/page.tsx`, `src/components/forms/register-form.tsx`                                                                      | Signup UI                              |
| `src/app/(auth)/login/page.tsx`, `src/components/forms/login-form.tsx`                                                                            | Shared login UI                        |
| `src/app/(auth)/forgot-password/page.tsx`, `src/components/forms/forgot-password-form.tsx`                                                        | Reset request UI                       |
| `src/app/(auth)/reset-password/page.tsx`, `src/components/forms/reset-password-form.tsx`                                                          | Token completion UI                    |
| `src/app/(dashboard)/dashboard/profile/page.tsx`, `src/components/forms/profile-form.tsx`, `src/components/forms/profile-password-reset-card.tsx` | Account profile and password-change UI |
| `src/auth.ts`, `src/proxy.ts`, `src/server/authorization-scope.ts`, `src/lib/rbac.ts`                                                             | Session setup and route access         |
| `src/server/actions/auth.ts`, `src/server/actions/password-reset.ts`, `src/server/actions/profile.ts`                                             | Mutations                              |
| `src/server/services/password-reset.ts`, `src/server/uploads/organization-logo.ts`                                                                | Token lifecycle and logo storage       |
| `src/models/organization.ts`, `src/lib/validations/auth.ts`, `src/lib/validations/profile.ts`, `src/lib/validations/errors.ts`                    | Persistence, schemas and field errors  |

Dependencies include MongoDB, Auth.js, bcryptjs, Zod, optional Cloudinary, optional SMTP/Nodemailer, and the shared rate limiter.

## Workflow sequence

```mermaid
flowchart TD
    A[Visitor opens register or login] --> B{Choose account action}
    B -->|Signup| C[register-form submits FormData]
    C --> D[registerOrganization validates and rate limits]
    D --> E{Valid, unique account and valid optional image?}
    E -->|No| F[Return field or account error]
    E -->|Yes| G[Optional Cloudinary upload; bcrypt hash; create Organization]
    G --> H[Redirect to login]
    B -->|Login| I[Auth.js Credentials authorize]
    I --> J[Zod check, rate limits, load active user, bcrypt compare]
    J --> K{Credentials valid?}
    K -->|No| L[Reject sign in]
    K -->|Yes| M[JWT claims and refreshed account/session scope]
    M --> N[proxy and RBAC route to role dashboard]
    B -->|Forgot password| O[Request generic response; issue hashed expiring token]
    O --> P[Optional SMTP reset email]
    P --> Q[Reset form submits token and new password]
    Q --> R{Token valid, current and unused?}
    R -->|No| S[Show invalid or expired link]
    R -->|Yes| T[Update password and invalidate prior sessions]
```

### Signup and login details

`register-form.tsx` validates `registerSchema` client-side before sending `FormData` to `registerOrganization`. `login-form.tsx` validates `loginSchema` before calling `signIn("credentials", ...)`. `forgot-password-form.tsx` and `reset-password-form.tsx` validate `passwordResetRequestSchema` and `passwordResetSchema` client-side before calling their server actions. Every form disables native popup-only validation (`noValidate`) while preserving `required` attributes and `*` indicators, displaying inline `FieldError` messages beside each missing or invalid field without invoking the server action when client validation fails. `registerOrganization` parses `registerSchema`, applies the per-IP signup limit, checks an optional logo signature, checks email uniqueness, uploads the logo if supplied, hashes the password with bcrypt cost 12, and creates an `OrganizationModel` record. Validation, upload failure, duplicate email, or general persistence failure returns `{ ok: false, error, fieldErrors? }`; success returns `{ ok: true, data: { id } }`. If a later signup step fails after upload, it attempts to delete the uploaded logo.

The Auth.js Credentials provider in `src/auth.ts` validates the login payload, applies IP and IP/email limits, loads the organization by email, requires `isActive`, and compares the password hash. Its JWT stores account ID, role, profile display fields, and session version. Session reads copy those JWT claims without opening MongoDB on every request; the account row is revalidated on a timed window (or after login) and inactive or stale `sessionVersion` values clear the session. `getSession()` awaits a request connection boundary before Auth.js so Cache Components prerender stays deterministic. `src/proxy.ts` and role-specific layouts redirect users who lack access. `/admin/login` redirects to `/login`; it is not a separate login implementation.

### Password reset

`requestPasswordReset` uses the same outward response whether an email exists or not. Signed-in `ORG` and `ADMIN` users can also trigger `requestProfilePasswordReset` from Profile, which resolves the authenticated account's registered email and reuses the same rate-limited reset-link flow without introducing OTPs or exposing other accounts. `src/server/services/password-reset.ts` stores only a token hash, enforces a 30-minute lifetime and one-time use, and updates the password on completion. Delivery requires SMTP and uses `AUTH_URL` to construct the link. Rate limits apply to reset requests and completions.

### Profile updates

`updateAccountProfile` derives the account identity and role from Auth.js rather than accepting an account ID from the form. It validates fields and optional logo, prevents email collisions, updates the account, and revalidates the profile/dashboard. Profile reads use `src/server/queries/profile.ts`.

## Validation, errors and limitations

- Invalid signup, login, password-reset, and profile inputs are rejected both client-side and server-side with `fieldErrors` via Zod before any database write; inactive accounts cannot sign in.
- Signup logo uploads require configured Cloudinary and valid image content; duplicate email is rejected.
- Forgot-password responses do not confirm account existence. SMTP is optional, so a request may be accepted without a delivered message when no sender is configured.
- Password reset tokens expire after 30 minutes and are single-use.
- Admin accounts are provisioned by `scripts/seed.ts`; signup creates organization-role accounts.
- Dashboard authorization and account activity are checked server-side; navigation visibility is not the only access control.

## Important files

| File                                                                            | Responsibility                                 |
| ------------------------------------------------------------------------------- | ---------------------------------------------- |
| `src/auth.ts`                                                                   | Auth.js provider, callbacks and session claims |
| `src/proxy.ts`, `src/lib/rbac.ts`                                               | Dashboard route gating and redirects           |
| `src/server/actions/auth.ts`                                                    | Organization signup                            |
| `src/server/actions/password-reset.ts`, `src/server/services/password-reset.ts` | Reset lifecycle                                |
| `src/server/actions/profile.ts`, `src/server/queries/profile.ts`                | Profile read/update                            |
| `src/models/organization.ts`                                                    | Organization identity, role and reset fields   |
| `src/server/rate-limit.ts`                                                      | Shared MongoDB rate limiting                   |

## Screenshots

<!-- Add screenshot here: screenshots/signup.png -->

![Login](../../tests/artifacts/screenshots/complete-demo/02-login-page.png)

<!-- Add screenshot here: screenshots/password-reset.png -->

![Profile](../../tests/artifacts/screenshots/complete-demo/15-org-profile.png)

![Profile updated](../../tests/artifacts/screenshots/complete-demo/16-org-profile-updated.png)

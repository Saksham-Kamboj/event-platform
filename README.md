# Gatherly — Event Management & Registration Platform 

A full-stack event platform built for the Addon Shareware hiring assignment. Organizations can create events, publish public event pages, collect free registrations and manage participants.

## Stack

- Next.js 16 App Router + TypeScript
- MongoDB Atlas + Mongoose
- Auth.js v5 Credentials + bcryptjs
- Zod validation
- Tailwind CSS v4 + Lucide React
- shadcn/ui with Radix UI
- Recharts for registration trends, QRCode for tickets, and Nodemailer for SMTP emails
- Server Actions for mutations and Route Handlers for CSV exports, uploads, and private file downloads

MongoDB fits this product because event registration answers can vary by event and landing-page sections are naturally an ordered document array. Related entities (events, ticket categories, form fields and registrations) are kept in separate collections so they can be queried and exported independently. The event name, email and phone are stored as dedicated fields; custom answers are stored in a flexible `answers` object.

## Requirements

- Node.js 20.9 or newer
- MongoDB Atlas database (or local MongoDB)
- pnpm

## Setup

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

Set `MONGODB_URI` and `AUTH_SECRET` in `.env.local`. Set
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` to
enable event, landing-page section image and registration file uploads. Configure
`SMTP_HOST`, `SMTP_PORT`, optional `SMTP_USER`/`SMTP_PASSWORD`, `SMTP_SECURE` and
`EMAIL_FROM` to send confirmation and password reset emails through Nodemailer.
Optional integrations can be left blank. Server environment variables are validated with Zod in
`src/lib/env.ts` when the server configuration is accessed. Generate an auth
secret with:

```bash
pnpm dlx auth secret
```

Run the seed command to create or refresh the platform admin account. In
development it also seeds a demo organization account:

```bash
pnpm seed
```

New registration attachments use Cloudinary authenticated delivery and can
only be downloaded through the signed-in event workspace.

### Test credentials

Both local development and the deployed environment use the following configured test accounts (`.env.example` holds placeholder template values for fresh setups):

| Role           | Email                         | Password      |
| -------------- | ----------------------------- | ------------- |
| Platform admin | `sakshamkamboj1999@gmail.com` | `Saksham@123` |
| Organization   | `sakshamkamboj2072@gmail.com` | `Saksham@123` |

Login buttons on `/login` prefill the configured `ADMIN_EMAIL` / `ADMIN_PASSWORD`
and `DEMO_ORG_EMAIL` / `DEMO_ORG_PASSWORD` values from the server environment
whenever both fields for an account are set (including in production), so use
only dedicated demo accounts and never expose a private administrator account.
`pnpm seed` seeds the admin account in all environments and creates/updates the
demo organization outside production (`NODE_ENV !== "production"`). Ensure the
MongoDB Atlas Network Access list allows your current IP before running `pnpm seed`.

Organization accounts and platform administrators sign in at `/login`; the
account role determines the dashboard they can access (if `/admin/login` is
requested, `src/proxy.ts` redirects it to `/login`). Platform administrators
manage organization access at `/dashboard/admin/organizations`.

Forgot-password requests use the configured SMTP sender and `AUTH_URL` to build
reset links. Tokens are stored as hashes, expire after 30 minutes, and can
only be used once. The response is the same whether or not the email belongs to
an account.

Open http://localhost:3000 and create an organization account. The registration
form accepts an optional logo image, which is uploaded to Cloudinary. Then create an event, set its details,
and publish it from Event Settings. The generated public URL is
`/event/<event-slug>`.

## Code quality checks

`pnpm lint` runs ESLint followed by the strict TypeScript check, so TypeScript errors such as implicit `any` parameters fail the lint command too. Run `pnpm typecheck` to run the TypeScript check by itself.
Run `pnpm test` to run the automated unit test suite (67 tests) covering dashboard role and session-scope rules, direct server action/API authorization boundaries, event-status matrix rules, event-setup and cancellation notifications, ticket category lifecycle, registration concurrency/rollback and form schema snapshots, password reset, email delivery, IST `dd-mm-yy` / 12-hour `AM/PM` parsing, rate limiting, private file routes, and end-to-end organizer-to-attendee journey checks. The direct API/action tests use Node's experimental test module mocking, so run them with Node 20.9+ supporting `--experimental-test-module-mocks`.

## Environment variables

See `.env.example`. Never commit `.env.local` or real API keys.

## Data model

```mermaid
erDiagram
  ORGANIZATION ||--o{ EVENT : owns
  EVENT ||--|| LANDING_PAGE : configures
  EVENT ||--o{ FORM_FIELD : defines
  EVENT ||--o{ TICKET_CATEGORY : offers
  EVENT ||--o{ REGISTRATION : receives
  TICKET_CATEGORY ||--o{ REGISTRATION : selected_for
```

Collections: `organizations`, `events`, `landingpages`, `formfields`, `ticketcategories`, `registrations`, `ratelimitbuckets`.

## End-to-end platform flow

```mermaid
flowchart TD
  A["1. Auth & Onboarding (/register, /login, /forgot-password)"] --> B["2. Org Dashboard (/dashboard)"]
  A --> G["Admin Panel (/dashboard/admin)"]
  B --> C["3. Create Event (/dashboard/events/new): Details -> Media -> Tickets -> Registration form -> Landing page -> Publish"]
  C --> D["4. Public Event Page (/event/slug)"]
  D --> E["5. Registration & Capacity Reservation (+ formFieldSnapshots)"]
  E --> F["6. Success Pass (/event/slug/success/code) + QR & Email"]
  E --> H["7. Event Workspace: Overview, Participants, QR Dialog & CSV Export"]
  G --> I["Org Access Controls & Event Takedown/Delete"]
```

1. **Auth & Onboarding:** Organizations register at `/register` (with optional Cloudinary logo) and sign in at `/login` alongside platform admins; forgot/reset password uses single-use hashed email tokens.
2. **Event Setup (6-Step Flow):** From `/dashboard/events/new`, creating an event atomically initializes the event, default ticket category, default registration fields, and landing page, then steps through **Details** (`dd-mm-yy` & `12-hour AM/PM` IST, capacity, registration window) -> **Media** (banner, logo, gallery, promo video) -> **Tickets** (categories, quantities, archive/restore/delete lifecycle) -> **Registration form** (dynamic fields, rules, file uploads) -> **Landing page** (`classic`/`editorial` templates, theme, 7 draggable sections, live preview) -> **Publish** (`Settings`: publish/unpublish/close/cancel/delete and copy/share link).
3. **Public Registration & Confirmation:** Visitors open `/event/<slug>`, pick an active ticket, submit custom answers (and optional private Cloudinary files), atomically reserve ticket & event capacity while saving `formFieldSnapshots`, and land on `/event/<slug>/success/<code>` with a printable/downloadable QR pass and confirmation email.
4. **Workspace & Admin Management:** Organizers track stats and 30-day trends in **Event overview**, filter/paginate attendees and preview QR tickets in **Participants**, download private files or export formula-escaped CSVs; platform admins monitor totals, toggle organization access, and takedown or delete cancelled empty events in `/dashboard/admin`. Cancelling or taking down an event stops registrations, notifies registered attendees by email when SMTP is configured, and replaces `/event/<slug>` with a cancelled notice while preserving records.

## Security notes

- Passwords are hashed with bcrypt.
- Dashboard pages, queries and CSV export use the organization ID from the authenticated session.
- Organization event routes, actions, queries, uploads and exports require an `ORG` session; event ownership is checked against the organization ID from Auth.js.
- Organization event deletion verifies session ownership, `DRAFT` or `CANCELLED` status and zero registrations on the server.
- Admin pages, queries and mutations verify the `ADMIN` role from the Auth.js session; admin event takedown marks an event cancelled and preserves registrations. Admins can delete only cancelled events with zero registrations.
- Profile reads and updates use the signed-in account ID and role from the Auth.js session; users cannot submit another account ID. Profile fields and optional logo files are validated on the server.
- Dashboard role access is enforced by the proxy and role-specific layouts; application links, redirects, revalidation and API URLs use the route registry in `src/lib/routes.ts`.
- Event, registration-form, participant-filter and export inputs are validated with Zod on the server.
- Registration uploads accept PDF, JPG, PNG and WebP files; content signatures are checked and uploads are limited to 5 MB total per registration.
- New registration files use Cloudinary authenticated delivery; downloads require an active admin or the event-owning organization session and stream through a `no-store` endpoint.
- Login attempts, organization signups, password resets, public event registrations, and authenticated image uploads use shared MongoDB fixed-window rate limits: 8 credential attempts and 30 attempts per IP per 15 minutes; 5 organization signups per IP per hour; 5 password reset requests per IP and 3 per email per hour, plus 20 reset completions per IP per 15 minutes; 12 event registrations per IP/event and 5 per IP/email/event per hour; and 30 image uploads per organization/IP per 15 minutes with a 100 per organization hourly cap. Buckets contain HMAC identifiers and expire automatically; storage failures fail closed for these operations.
- Public pages serve full event content only for `PUBLISHED` and `CLOSED` events; `CANCELLED` events display a cancelled notice without landing-page content or registration forms, and `DRAFT` events remain unavailable (404). Cancelling or taking down an event triggers attendee cancellation emails when SMTP is configured while preserving registration records.
- CSV values beginning with `=`, `+`, `-` or `@` are escaped.
- Add email verification and stronger operational monitoring before production use.

## Assumptions

- One organization owns an event.
- Event dates and times are entered and displayed in `Asia/Kolkata` (IST) using `dd-mm-yy` and `12-hour AM/PM` format.
- Full name, email and phone remain required on every registration; organizations can add, remove and configure custom fields.
- Registrations are free.
- Duplicate email is blocked per event.
- Event unpublishing and cancellation preserve existing registrations. A cancelled event with no registrations can be hard-deleted.
- Hard deletion is limited to draft/cancelled events without registrations; admins can delete only cancelled events.

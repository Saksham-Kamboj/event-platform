# Gatherly — Event Management & Registration Platform 

A full-stack event platform built for the Addon Shareware hiring assignment. Organizations can create events, publish public event pages, collect free registrations and manage participants.

## Stack

- Next.js 16 App Router + TypeScript
- MongoDB Atlas + Mongoose
- Auth.js v5 Credentials + bcryptjs
- Zod validation
- Tailwind CSS v4 + Lucide React
- shadcn/ui with Radix UI
- Server Actions for mutations and Route Handlers for CSV export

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
development it also seeds a demo organization, a published event, its free
ticket category, default registration fields and landing page:

```bash
pnpm seed
```

New registration attachments use Cloudinary authenticated delivery and can
only be downloaded through the signed-in event workspace. To convert existing
public Cloudinary attachment URLs, configure the same Cloudinary credentials
and MongoDB URI used by the app and inspect the dry-run summary:

```bash
pnpm migrate:registration-files
```

After reviewing the eligible count, explicitly apply the migration:

```bash
pnpm migrate:registration-files -- --apply
```

The script changes matching assets to authenticated delivery and replaces their
registration answers with private file metadata. Existing attachments are not
private until migration completes and Cloudinary cache invalidation takes effect.

Login buttons fill the exact `ADMIN_EMAIL` / `ADMIN_PASSWORD` and
`DEMO_ORG_EMAIL` / `DEMO_ORG_PASSWORD` values from the server environment; each
button is shown only when both fields for that account are set, including in
production. These values are sent to the login page to prefill credentials, so
use only dedicated demo accounts and never expose a real administrator account.
The seed uses those same values and creates the demo organization and event only
outside production. The `.env.example` credentials are local-only examples;
replace them before using a deployed environment. In production the seed creates
only the admin account. The demo event is “Gatherly Community Summit”. Ensure the
MongoDB Atlas Network Access list allows your current IP before running the
seed command.

Organization accounts and platform administrators sign in at `/login`; the
account role determines the dashboard they can access. The legacy `/admin/login`
URL redirects to `/login`. Platform administrators manage organization access at
`/dashboard/admin/organizations`.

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
Run `pnpm test` to run dashboard role and session-scope tests, direct server
action/API authorization tests, event-status tests, event-setup rollback tests,
inactive-account session refresh tests, and registration concurrency/rollback
tests. The direct API/action tests use Node's experimental test module mocking,
so run them with a Node version that supports `--experimental-test-module-mocks`.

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

Collections: `organizations`, `events`, `landingpages`, `formfields`, `ticketcategories`, `registrations`.

## Implemented in this starter

- Organization registration with bcrypt password hashing and duplicate-email check
- Admin-seeded organization activation and deactivation
- Credentials login/logout and protected dashboard routes
- Shared organization identity component keeps the saved logo, name and email consistent in the homepage header, dashboard account menu and admin tables
- Dashboard sidebar Gatherly logo links back to the public homepage (`/`) and is separated from the navigation below
- Organization dashboard with workspace stats, upcoming/past events and recent registrations
- Organization event list with links to each event's management workspace
- Dynamic dashboard breadcrumbs show the current admin or organization route and event name
- Shared data tables provide a three-dot row-action menu with Copy row ID first and page-specific actions after it
- Shared event-workflow order keeps the sidebar, event overview tabs and event-creation steps aligned; event Details and Media remain editable from dedicated workspace steps
- Persistent event-workspace selector keeps event tools available across organization pages
- Event overview with per-ticket registration counts, remaining capacity and a 30-day registration chart
- Step-by-step event creation and editing with validated details, registration windows, Cloudinary banner/logo/gallery uploads, a promotional video link and generated unique slug
- Event overview and basic event setup screens
- Ticket category editor for adding and updating free ticket types, per-category quantities, and remaining seats
- Event-wide registration limits and scheduled opening/closing times with server-side capacity and date checks
- Landing-page builder with editable templates, headings, banner, theme, seven configurable sections, drag-and-drop ordering and a live shared-renderer preview
- Dynamic registration form builder with configurable field types, options, required flags, validation and Cloudinary-backed file uploads; saved fields render and validate on the public form
- Publish/unpublish actions and close/reopen registration controls
- Public pages for published events; closed events remain visible without the registration form
- Free registration with duplicate-email check, ticket capacity reservation, event-wide capacity reservation and rollback on failure
- Registration confirmation email through Nodemailer SMTP when configured, with delivery status on the success page
- Registration success page with unique registration code and a downloadable QR ticket
- Participant search, ticket/date filters, paginated results and a detail view of submitted custom answers
- Organization-checked CSV export with ticket categories, custom answers and spreadsheet formula escaping
- Organization owners can hard-delete their draft or cancelled events when no registrations exist; administrators can delete cancelled events with no registrations, and associated setup data is removed
- Event cancellation as an ownership-checked status change that preserves registrations
- Shared organization and platform-admin sign-in, with role-based dashboard access
- Shared profile page for organization and admin accounts, with editable account details and Cloudinary logo updates
- Admin overview with platform totals, all-organization access controls, and a paginated event review/takedown list
- Responsive dashboard navigation, route loading skeletons, field-level registration validation, and global form feedback toasts

## Remaining work / known limitations

- Hard deletion is limited to draft or cancelled events with zero registrations. Organization owners can delete their own events; administrators can delete cancelled events. Events with registrations are retained and cancelled/taken down instead.
- Email confirmations and password resets require valid SMTP settings and a sender address in `.env.local`.
- Full database-backed integration tests are not included. The automated unit suite covers role/scope policies, status rules, event setup failure cleanup, registration concurrency and rollback behavior, and fixed-window rate-limit behavior.
- Event creation and participant registration use MongoDB transactions when the database supports them. Standalone local MongoDB falls back to compensating cleanup/rollback; that fallback is best-effort and is not equivalent to a transaction if the process stops mid-operation. Use a replica-set MongoDB deployment for crash-safe multi-document consistency.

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
- New registration files use Cloudinary authenticated delivery; downloads require an active admin or the event-owning organization session and stream through a no-store endpoint. Existing public attachment URLs require the documented migration before being considered private.
- Login attempts, organization signups, public event registrations and authenticated image uploads use shared MongoDB fixed-window rate limits. Limits are 8 credential attempts and 30 attempts per IP per 15 minutes; 5 organization signups per IP per hour; 12 event registrations per IP/event and 5 per IP/email/event per hour; and 30 image uploads per organization/IP per 15 minutes with a 100 per organization hourly cap. Buckets contain HMAC identifiers and expire automatically; storage failures fail closed for these operations.
- Public pages return `PUBLISHED` and `CLOSED` events; draft and cancelled events remain unavailable.
- CSV values beginning with `=`, `+`, `-` or `@` are escaped.
- Add email verification and stronger operational monitoring before production use.

## Assumptions

- One organization owns an event.
- Event times are entered in the organization's local timezone; the initial UI assumes IST.
- Full name, email and phone remain required on every registration; organizations can add, remove and configure custom fields.
- Registrations are free.
- Duplicate email is blocked per event.
- Event unpublishing and cancellation preserve existing registrations. A cancelled event with no registrations can be hard-deleted.
- Hard deletion is limited to draft/cancelled events without registrations; admins can delete only cancelled events.

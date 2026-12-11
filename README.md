# Gatherly Event Management Platform

Gatherly is a full-stack event management and free-registration application built for the Addon Shareware hiring assignment. Organizations create and publish event pages, define registration forms and ticket categories, and manage attendees. Platform administrators manage organization access and event takedowns.

**Live deployment:** https://gatherly-event-platform.vercel.app/

## Table of contents

- [Project overview](#project-overview)
- [Objectives and assignment](#objectives-and-assignment)
- [Key features](#key-features)
- [Technology stack](#technology-stack)
- [System architecture](#system-architecture)
- [High-level application flow](#high-level-application-flow)
- [Project structure](#project-structure)
- [Installation and setup](#installation-and-setup)
- [Environment variables](#environment-variables)
- [Run the application](#run-the-application)
- [Workflow documentation](#workflow-documentation)
- [Assignment coverage](#assignment-coverage)
- [Additional implementations](#additional-implementations)
- [Implementation notes and limitations](#implementation-notes-and-limitations)
- [Future scope](#future-scope)
- [Screenshots](#screenshots)
- [Conclusion](#conclusion)

## Project overview

The application supports an organization’s event lifecycle, from account registration through event setup, publication, visitor registration, and participant management. Events and related data are stored in MongoDB using Mongoose models. Auth.js credentials authentication and server-side access checks separate organization and administrator capabilities.

All registrations are free. There is no payment provider or checkout workflow. Public event pages use `/event/<slug>` and successful registrations continue to `/event/<slug>/success/<code>`.

## Objectives and assignment

The supplied [Event Management Hiring Assignment](Event_Management_Hiring_Assignment.docx) describes an event platform with organization authentication, an event dashboard, event authoring, landing-page and form builders, free ticket categories, public registration, participant management, and an optional platform-admin panel. This repository implements those end-to-end flows, with the differences and additions summarized below.

## Key features

- Organization signup, credential login, logout, profile editing, and password reset.
- Organization-scoped dashboard and event workspace.
- Multi-step event authoring, event media, free ticket categories, configurable forms, and a landing-page builder.
- Explicit pre-publish review tied to the current saved setup revision; later setup saves require another review before publishing.
- Event setup progress reflects saved completion per step; navigation alone does not mark steps complete, and the sidebar remains unchanged.
- Event setup progress is loaded by the event-specific workspace layout and shared across that event's pages; successful actions update the shared display immediately.
- Client-side and server-side required-field validation across authentication, profile, event authoring, and public registration forms blocks saving missing or invalid required inputs and returns field-level errors without updating stored records or setup progress.
- Public event pages, registration windows and capacity checks, attendee confirmation, QR pass, and optional email.
- Selective Next.js Cache Components (`use cache`, `cacheLife`, `cacheTag`) with `updateTag` invalidation for published events, organization summaries/options, event overviews, public landing content (keeping seat counts, registration windows, and participant/registration flows live), and admin totals. Public published-event listings use a longer `hours` cache profile; other cached queries follow `CACHE_TTL_SECONDS`.
- Participant search/filtering, detail view, private attachment downloads, and CSV export.
- Platform administrator dashboard, organization activation controls, event takedown, and restricted deletion.

## Technology stack

| Area              | Implementation                                                 |
| ----------------- | -------------------------------------------------------------- |
| Web framework     | Next.js 16 App Router, React 19, TypeScript                    |
| Server operations | Next.js Server Actions and Route Handlers                      |
| Database          | MongoDB with Mongoose                                          |
| Authentication    | Auth.js v5 Credentials, JWT sessions, bcryptjs password hashes |
| Validation        | Zod schemas on server-side action and route boundaries         |
| UI                | Tailwind CSS v4, shadcn/ui, Radix UI, Lucide React             |
| Integrations      | Cloudinary uploads, SMTP via Nodemailer, QRCode, Recharts      |
| Tests             | Node test runner and TypeScript via `tsx`                      |

MongoDB stores the event’s related records in separate collections; flexible participant answers and landing-section content use mixed document fields. The code does not use a separate REST backend: pages, server actions, route handlers, services, and models are within the Next.js application.

### Persisted relationships

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : owns
    EVENT ||--|| LANDING_PAGE : configures
    EVENT ||--o{ FORM_FIELD : defines
    EVENT ||--o{ TICKET_CATEGORY : offers
    EVENT ||--o{ REGISTRATION : receives
    TICKET_CATEGORY ||--o{ REGISTRATION : selected_for
```

| Collection         | Model                  | Main relationship or purpose                                                                                                    |
| ------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `organizations`    | `OrganizationModel`    | Organization/admin accounts, role, active state and password-reset metadata                                                     |
| `events`           | `EventModel`           | Organization-owned event details, status/capacity counters, per-step setup progress, setup revision, and reviewer/time metadata |
| `landingpages`     | `LandingPageModel`     | One page per event, template/theme and ordered section documents                                                                |
| `formfields`       | `FormFieldModel`       | Ordered registration field definitions per event                                                                                |
| `ticketcategories` | `TicketCategoryModel`  | Free ticket choices and quantity/sold counters per event                                                                        |
| `registrations`    | `RegistrationModel`    | Participant identity, ticket reference, answers and form snapshots                                                              |
| `ratelimitbuckets` | `RateLimitBucketModel` | Hashed fixed-window rate-limit keys with TTL expiry                                                                             |

## System architecture

```mermaid
flowchart LR
    Browser[Browser: App Router pages and client components] --> Pages[Next.js pages and layouts]
    Pages --> Actions[Server Actions]
    Pages --> Queries[Server queries]
    Actions --> Services[Domain services and validation]
    Queries --> Services
    Actions --> Models[Mongoose models]
    Queries --> Models
    Models --> Mongo[(MongoDB collections)]
    Actions --> Cloudinary[Cloudinary uploads]
    Actions --> SMTP[SMTP email via Nodemailer]
    Browser --> Handlers[Route Handlers: upload, export, private download]
    Handlers --> Models
    Handlers --> Cloudinary
    Auth[Auth.js and authorization scope] -. protects .-> Actions
    Auth -. protects .-> Pages
    Auth -. protects .-> Handlers
```

## High-level application flow

```mermaid
flowchart TD
    A[Organization registers or signs in] --> B[Organization dashboard]
    B --> C[Create event and initialize defaults]
    C --> D[Edit details and media]
    D --> E[Configure tickets and registration form]
    E --> F[Build and preview landing page]
    F --> G{Publish readiness passes?}
    G -->|No| F
    G -->|Yes| H[Organizer marks the current setup review complete]
    H --> I{Setup revision still current?}
    I -->|No| F
    I -->|Yes| J[Publish public event URL]
    J --> K[Visitor selects ticket and submits form]
    K --> L{Validation, availability and capacity pass?}
    L -->|No| K
    L -->|Yes| M[Save registration and reserve capacity]
    M --> N[Success pass, QR code and optional email]
    M --> O[Organizer views participant and exports CSV]
    P[Administrator] --> Q[Manage organization access and events]
    Q -->|Takedown| J
```

## Project structure

```text
src/
  app/                 App Router pages, layouts, public pages and route handlers
  components/          Auth, dashboard, form, landing-page and shared UI components
  hooks/               Reusable client hooks
  lib/                 Routes, environment, database, RBAC, status and Zod schemas
  models/              Mongoose collection schemas
  server/actions/      Authenticated and public server mutations
  server/queries/      Read-side data access for pages and dashboards
  server/services/     Registration, setup, lifecycle and password-reset logic
  server/uploads/      Cloudinary integration and private registration files
docs/                  Workflow-specific developer documentation
scripts/seed.ts        Admin and development organization seeding
```

## Installation and setup

Requirements: Node.js 20.9 or later, pnpm, and a MongoDB database reachable by the application.

```bash
cp .env.example .env.local
pnpm install
```

Configure the required database URI and authentication secret in `.env.local`. Configure optional Cloudinary and SMTP settings only when those integrations are needed. The server environment is parsed by `src/lib/env.ts`. Never commit `.env.local` or real credentials.

Generate an Auth.js secret for a fresh local setup with `pnpm dlx auth secret`.

The seed script creates/updates the configured administrator and, outside production, the configured demo organization. Set the `ADMIN_*` and `DEMO_ORG_*` values before running it:

```bash
pnpm seed
```

## Environment variables

Names below are read from `.env.example` and `src/lib/env.ts`; values are intentionally omitted.

| Variable names                                                                      | Purpose                                                                |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `MONGODB_URI`                                                                       | MongoDB connection; required                                           |
| `AUTH_SECRET`, `AUTH_URL`, `NODE_ENV`                                               | Auth.js and environment configuration                                  |
| `CACHE_TTL_SECONDS`                                                                 | Cache lifetime in seconds for `"use cache"` queries (default: `1800`)  |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`              | Optional image and registration-file storage                           |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Optional email delivery                                                |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD`                        | Administrator seed and optional login-prefill configuration            |
| `DEMO_ORG_NAME`, `DEMO_ORG_EMAIL`, `DEMO_ORG_PHONE`, `DEMO_ORG_PASSWORD`            | Development organization seed and optional login-prefill configuration |

## Run the application

```bash
pnpm dev
```

Open https://gatherly-event-platform.vercel.app/ (or `http://localhost:3000` when running locally). When `ADMIN_EMAIL` / `ADMIN_PASSWORD` or `DEMO_ORG_EMAIL` / `DEMO_ORG_PASSWORD` are configured in your environment, `/login` displays **Use Platform admin** and **Use Organization** demo quick-fill buttons so you can sign in without hardcoding credentials in documentation. Other available scripts are `pnpm build`, `pnpm start`, `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm test:e2e:demo`, `pnpm test:e2e:headed`, and `pnpm test:e2e:report` (see [tests/README.md](tests/README.md) for `.env.local` setup, `tests/artifacts/` outputs, and troubleshooting). The unit test suite uses Node’s test runner with module mocking support.

## Workflow documentation

Each document covers one connected user workflow and traces the actual UI, server entry points, persistence, validations, and edge cases.

| Workflow                                                                          | Documentation                                               |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Signup, login, password reset, authorization and profile                          | [Authentication and account](docs/authentication/README.md) |
| Organization-scoped dashboard and event summaries                                 | [Organization dashboard](docs/dashboard/README.md)          |
| Dashboard, event creation, details, media, tickets, form and landing-page builder | [Event authoring](docs/event-authoring/README.md)           |
| Readiness, publishing, closing, cancellation and deletion                         | [Publishing and event lifecycle](docs/publishing/README.md) |
| Public event, dynamic registration, capacity reservation and confirmation         | [Public registration](docs/registration/README.md)          |
| Event statistics, participant search, details, files and CSV export               | [Participant management](docs/participants/README.md)       |
| Admin totals, organization status, takedown and restricted deletion               | [Platform administration](docs/administration/README.md)    |

## Assignment coverage

| Assignment area                              | Verified implementation                                                                                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Organization registration and authentication | Implemented: registration, login/logout, hashed passwords, role checks and organization-scoped server access.                                                 |
| Organization dashboard                       | Implemented: totals, active/upcoming/past event views and recent registrations; event overview includes registration trend chart.                             |
| Event creation                               | Implemented: details, IST date/time input, location/mode, organizer contacts, banner/logo, gallery and promo video URL.                                       |
| Landing-page builder                         | Implemented: classic/editorial templates, theme, preview, seven section types, visibility and drag-and-drop ordering.                                         |
| Dynamic registration forms                   | Implemented: ten field types including file, options, required state, length/number rules, server validation and public rendering.                            |
| Ticket categories and capacity               | Implemented: free categories, quantities, active/archive lifecycle, event maximum, registration window, remaining capacity and automatic availability checks. |
| Publishing and public link                   | Implemented: generated unique slug, publish/unpublish, close, public event route and readiness validation.                                                    |
| Participant registration                     | Implemented: identity/custom answers, chosen category, unique registration code, success page, QR pass, optional email.                                       |
| Event management workspace                   | Implemented: stats, category breakdown, trend chart, participant filters/details, CSV and authorized file downloads.                                          |
| Admin panel (bonus)                          | Implemented: aggregate dashboard, organization activation, event takedown and deletion restricted to cancelled events without registrations.                  |
| UI/UX                                        | Responsive Next.js UI with dashboard chrome and event-workspace skeletons, plus loading/error/empty states and client/server validation on inspected routes.  |

## Additional implementations

- Password reset with single-use hashed tokens and expiry (from login and from Profile for `ORG` and `ADMIN` accounts).
- Organization profile editing and optional logo upload.
- Private authenticated registration-file delivery, MIME signature checks, total upload limit, and image upload endpoint.
- Ticket category archive/restore and protections for categories with registrations or the last usable category.
- Registration form field snapshots preserve the historical labels/types for participant detail and export after form edits.
- Registration reservation uses MongoDB transactions when available, with a guarded manual reservation/rollback fallback when transaction support is unavailable.
- Shared MongoDB fixed-window rate limiting for sensitive auth, registration, reset, and upload operations.
- CSV formula-prefix escaping and route registry for application links.
- JWT session claims are reused across requests, with organization revalidation on a timed window instead of a MongoDB round-trip on every `auth()` call; MongoDB connections are pooled and reused per warm serverless isolate.
- Cloudinary delivery URLs apply resize/format transforms for public banners; Vercel deploy targets the `bom1` region with a `/api/health` keep-alive route used by an in-app warmup ping (and optional external cron).
- Dashboard and event-workspace Suspense fallbacks show chrome/step skeletons instead of a blank content area while session or setup progress streams in.

## Implementation notes and limitations

- Public registrations are free; payment processing is not implemented.
- Email is conditional on SMTP configuration. Confirmation email status is stored on each registration.
- Cloudinary is optional for setup, but upload features require its credentials.
- `/admin/login` redirects to `/login`; both roles authenticate through the same credentials page.
- Event date and time inputs are interpreted in Asia/Kolkata (IST); displayed date format is `dd-mm-yy` and time format is 12-hour AM/PM.
- A cancelled event retains registrations. Hard deletion is guarded by status and registration count; organization deletion permits only draft/cancelled events with no registrations, while administrator deletion is for cancelled events with no registrations.
- Demo login credentials are not hardcoded in this README; instead, configure `ADMIN_*` and `DEMO_ORG_*` in `.env` and use the **Use Platform admin** / **Use Organization** quick-fill buttons on `/login` for local or reviewer testing.
- The code’s rate limiter fails closed when its MongoDB storage cannot be used, so database availability affects the guarded operations.
- Serverless cold starts (Vercel Hobby idle + MongoDB Atlas handshake) can still make the first request after idle slower than a long-running local `pnpm start`; keep Atlas in the same region as the Vercel deployment when possible.

## Future scope

The assignment mentions payment as unnecessary for this free-registration product. If the product later requires paid events, a payment workflow would need to be designed and added; it is not part of the current implementation. Email verification and operational monitoring are also identified in the source README as possible production improvements, not implemented features.

## Demo video

Full Playwright E2E journey (`pnpm test:e2e:demo`):

<video src="tests/artifacts/videos/complete-demo.webm" controls width="100%"></video>

[Download complete-demo.webm](tests/artifacts/videos/complete-demo.webm)

## Screenshots

Captured into `tests/artifacts/screenshots/complete-demo/` (committed for GitHub README/docs). Re-run `pnpm test:e2e:demo` to refresh.

| Step                     | Screenshot                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------ |
| Homepage                 | ![Homepage](tests/artifacts/screenshots/complete-demo/01-homepage.png)                                 |
| Login                    | ![Login](tests/artifacts/screenshots/complete-demo/02-login-page.png)                                  |
| Organization dashboard   | ![Organization dashboard](tests/artifacts/screenshots/complete-demo/03-org-dashboard.png)              |
| Events list              | ![Events list](tests/artifacts/screenshots/complete-demo/04-events-list.png)                           |
| Event created            | ![Event created](tests/artifacts/screenshots/complete-demo/05-event-created.png)                       |
| Event media              | ![Event media](tests/artifacts/screenshots/complete-demo/06-event-media.png)                           |
| Tickets                  | ![Tickets](tests/artifacts/screenshots/complete-demo/07-tickets-configured.png)                        |
| Registration form        | ![Registration form](tests/artifacts/screenshots/complete-demo/08-registration-form.png)               |
| Landing page             | ![Landing page](tests/artifacts/screenshots/complete-demo/09-landing-page.png)                         |
| Final review             | ![Final review](tests/artifacts/screenshots/complete-demo/10-review-completed.png)                     |
| Published                | ![Published](tests/artifacts/screenshots/complete-demo/11-event-published.png)                         |
| Public event             | ![Public event](tests/artifacts/screenshots/complete-demo/12-public-event.png)                         |
| Registration confirmed   | ![Registration confirmed](tests/artifacts/screenshots/complete-demo/13-participant-registered.png)     |
| Participant verified     | ![Participant verified](tests/artifacts/screenshots/complete-demo/14-participant-verified.png)         |
| Organization profile     | ![Organization profile](tests/artifacts/screenshots/complete-demo/15-org-profile.png)                  |
| Profile updated          | ![Profile updated](tests/artifacts/screenshots/complete-demo/16-org-profile-updated.png)               |
| Admin overview           | ![Admin overview](tests/artifacts/screenshots/complete-demo/17-admin-overview.png)                     |
| Admin organizations      | ![Admin organizations](tests/artifacts/screenshots/complete-demo/18-admin-organizations.png)           |
| Organization deactivated | ![Organization deactivated](tests/artifacts/screenshots/complete-demo/19-organization-deactivated.png) |
| Organization reactivated | ![Organization reactivated](tests/artifacts/screenshots/complete-demo/20-organization-reactivated.png) |
| Admin events             | ![Admin events](tests/artifacts/screenshots/complete-demo/21-admin-events.png)                         |
| Event taken down         | ![Event taken down](tests/artifacts/screenshots/complete-demo/22-event-taken-down.png)                 |

## Conclusion

Gatherly implements the assignment’s event lifecycle from organization onboarding through public registration and participant administration, with role-scoped data access and optional email/file integrations. The workflow documents above provide code-level navigation into each feature.

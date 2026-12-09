# Gatherly -- Updated Implementation & Improvement Plan

**Project:** Event Management & Registration Platform\
**Repository:** `event-platform`\
**Primary stack:** Next.js 16, TypeScript, Tailwind CSS v4, shadcn/ui,
MongoDB Atlas, Mongoose, Auth.js, Zod, React Hook Form, Cloudinary,
Resend\
**Purpose:** This document is the consolidated implementation brief for
completing and hardening the existing project. It is intended to be
given to Codex or another coding agent together with the current
repository.

------------------------------------------------------------------------

## 1. Instructions for the coding agent

You are working on an existing application. This is an enhancement and
hardening task, **not a greenfield rewrite**.

1.  Read `README.md`, `PLAN.md`, `tracker.md`, `AGENTS.md`,
    `package.json`, and the existing source before changing code.
2.  Treat the current repository as the source of truth. Do not assume a
    feature is missing merely because it appears in this document.
3.  Inspect the relevant implementation and tests first. Preserve
    completed features and existing UX.
4.  Implement only genuine gaps. If a requirement is already correctly
    implemented and tested, do not rewrite it; add or improve tests and
    update the tracker.
5.  Do not remove, rename, or replace working routes, actions, database
    fields, UI components, or environment variables without checking
    every usage and providing a safe migration.
6.  Do not introduce a new framework, database, ORM, state library, or
    architectural layer without a clear need.
7.  Do not invent successful test results. Run the required commands and
    report the actual output.
8.  Keep changes incremental, focused, typed, and reviewable. Avoid
    unrelated refactoring.
9.  Never expose, print, commit, or copy real secrets. Do not put real
    `.env.local` values in documentation.
10. Before finishing, update `tracker.md` and `README.md` so they
    accurately describe what is implemented, what remains, and what was
    actually verified.

### Required completion report

At the end, provide: - Files changed and why. - Features fixed or
added. - Database/index/migration changes, if any. - Environment
variables added or changed. - Commands run and exact pass/fail
results. - Tests added and test coverage areas. - Remaining risks and
manual verification steps. - Deployment and demo status (do not claim
completion unless verified).

------------------------------------------------------------------------

## 2. Existing project baseline

The existing tracker reports the following core modules as implemented:

-   Organization registration, login/logout, profile and account
    activation.
-   Organization dashboard and event list.
-   Event creation/editing, media uploads and event lifecycle.
-   Landing-page builder with templates, sections, theme, preview and
    drag-and-drop.
-   Dynamic registration form builder, server-side validation and file
    fields.
-   Ticket categories, registration windows and capacity checks.
-   Public event pages, publishing and unpublishing.
-   Participant registration, confirmation email and QR ticket.
-   Participant search, filters, details and CSV export.
-   Admin panel and role-based access control.
-   Mongoose models, environment validation, shadcn/ui and Tailwind
    styling.
-   RBAC access-matrix tests.

The tracker also identifies these items as incomplete or production
follow-ups:

-   MongoDB transaction protection for multi-document workflows.
-   Private delivery for sensitive participant uploads.
-   Rate limiting and abuse protection.
-   Responsive visual verification at required viewport sizes.
-   Full automated test coverage.
-   Live deployment and demo video verification.
-   Admin audit history.
-   Some SEO/social metadata and large-export hardening.

**Important correction:** The tracker says upload content-signature
validation and slug collision suffixing are already implemented. Verify
those implementations and preserve them. Do not re-add them blindly. Add
missing edge-case handling and tests only if needed.

------------------------------------------------------------------------

## 3. Priority definitions

  -----------------------------------------------------------------------
  Priority                            Meaning
  ----------------------------------- -----------------------------------
  P0 -- Release blocker               Must be fixed and verified before
                                      considering the project
                                      submission-ready.

  P1 -- Important                     Strongly recommended for a reliable
                                      and secure application.

  P2 -- Production hardening          Important before real users,
                                      sensitive data or larger traffic.

  P3 -- Polish                        Quality improvements that should
                                      not destabilize completed core
                                      functionality.
  -----------------------------------------------------------------------

Do not spend time adding unrelated new features until P0 work is
complete.

------------------------------------------------------------------------

# 4. P0 -- Release blockers

## 4.1 Verify installation, types, lint and production build

Inspect `package.json`, `pnpm-lock.yaml`, Node version requirements and
package-manager configuration.

Run:

``` bash
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm lint
pnpm test
pnpm build
```

Requirements:

-   Use the package manager and lockfile already committed by the
    project.
-   Do not regenerate or replace the lockfile without a reason.
-   Resolve TypeScript errors, ESLint errors, build errors and failing
    tests.
-   Do not hide errors using `any`, `@ts-ignore`, broad eslint disables
    or unsafe casts.
-   If the environment cannot access the package registry, record the
    exact network error and do not claim the build passed.
-   Add a documented Node.js and pnpm version requirement if it is not
    already present.
-   Ensure CI uses the same install/build commands.

**Acceptance criteria** - Frozen dependency installation succeeds in a
network-enabled environment. - Lint, tests and production build all
finish with exit code `0`. - No secrets or generated build artifacts are
committed.

## 4.2 Make event creation consistent

**Relevant area:** `src/server/actions/events.ts` and event-related
models/services.

Inspect the event creation workflow. The current implementation may
create the event and then create related ticket categories, default form
fields and landing-page data as separate operations.

Problem to prevent: if one related operation fails, an incomplete event
can remain in the database.

Implement one of these safe approaches:

**Preferred:** Use a MongoDB transaction/session for the event and all
required related records, provided the deployment database supports
transactions (Atlas replica set does).

**Alternative:** If transactions cannot be used in a supported
development environment, implement explicit compensating cleanup. If any
required child creation fails, delete all records created by that
attempt and delete the newly created event. Preserve the original error
and log a safe correlation ID, not private form data.

Requirements: - Validate the full input before writing. - Create event,
default ticket category, default identity fields and landing-page record
consistently. - Ensure every operation uses the same session when using
a transaction. - Do not report success until all required records are
committed. - Avoid duplicate default records on retries. - Make retry
behavior safe and deterministic. - Add tests for failure at each
child-record creation step.

**Acceptance criteria** - A successful create operation always produces
all required related records. - A simulated failure at any intermediate
step leaves no orphaned event or partial child records. - Repeating a
request cannot create duplicate defaults.

## 4.3 Make participant registration concurrency-safe and recoverable

**Relevant area:** `src/server/actions/registrations.ts`,
registration/ticket/event models and related services.

Current behavior includes atomic conditional seat-counter updates and
rollback if registration persistence fails. Preserve this protection.
Improve it so a process crash or partial multi-document failure cannot
permanently desynchronize ticket/event counters and registrations.

Implement a MongoDB transaction for: 1. Rechecking event
publication/registration state and date window. 2. Rechecking the
selected ticket belongs to the event and is active/available. 3.
Enforcing the unique event/email registration rule. 4. Reserving one
ticket seat. 5. Reserving one event-wide seat when an event maximum
exists. 6. Creating the registration and its unique registration code.
7. Committing all changes together.

Use conditional updates so capacity cannot be exceeded under concurrent
requests. Do not use a read-then-write capacity check.

If transactions are not available in a particular local test
environment: - Keep atomic conditional updates. - Keep compensating
rollback. - Make rollback idempotent and observable. - Document that the
fallback is not equivalent to a transaction under process crashes. - Do
not silently claim full transactional consistency.

Add tests for: - Two simultaneous requests for the last ticket. - Two
simultaneous requests for the last event-wide seat. - Duplicate email
submissions arriving at the same time. - Invalid ticket ID or ticket
belonging to another event. - Registration start time not reached. -
Registration end time passed. - Event unpublished/cancelled/closed
during submission. - Registration insert failure after reservation. -
Transaction abort and retry behavior.

**Acceptance criteria** - Sold count never exceeds ticket quantity. -
Event registration count never exceeds event maximum. - A failed/aborted
registration does not consume capacity. - One event/email pair cannot
create two registrations. - Registration and capacity updates commit or
roll back together when transactions are supported.

## 4.4 Verify authorization across every server boundary

**Relevant areas:** `src/server/authz.ts`, `src/server/actions/`,
`src/server/queries/`, API route handlers, upload and CSV endpoints,
Auth.js callbacks and `src/proxy.ts`.

Review all reads and writes, not just page visibility.

Requirements: - Derive organization ID and role from the authenticated
server session only. - Never trust a client-supplied organization ID,
role, owner ID or admin flag. - Every organization event query must
scope by both event ID and session organization ID. - Every ticket, form
field, landing page and registration mutation must first prove ownership
through its parent event. - Admin-only actions must independently check
the `ADMIN` role on the server. - Upload and CSV API endpoints must
perform the same authorization checks. - Prevent an organization from
reading another organization's participant records or file metadata. -
Prevent inactive organizations from continuing to use stale sessions. -
Keep authorization in server functions/actions even when `proxy.ts`
protects the route.

Create or extend an authorization test matrix for: - Anonymous
visitor. - Active organization owner. - Inactive organization owner. -
Different organization owner. - Admin. - Invalid or expired session.

Test both page access and direct server action/API invocation. UI hiding
is not authorization.

**Acceptance criteria** - Cross-organization reads and writes are
rejected server-side. - Non-admins cannot invoke admin actions
directly. - Inactive accounts lose protected access. - Tests cover
actions and APIs, not only route redirects.

## 4.5 Verify all event status and public route behavior

Expected behavior:

  -----------------------------------------------------------------------
  Event state       Organizer         Public event page Accept
                    dashboard                           registrations
  ----------------- ----------------- ----------------- -----------------
  DRAFT             Visible           Not available     No

  PUBLISHED and     Visible           Available         Yes, subject to
  open                                                  dates/capacity

  CLOSED            Visible           Available with    No
                                      closed state      

  CANCELLED         Visible with      Not available or  No
                    cancelled state   clear             
                                      cancellation      
                                      page,             
                                      consistently      
                                      documented        
  -----------------------------------------------------------------------

Requirements: - Recheck status inside the registration action; do not
rely on public page state. - Prevent direct registration against draft,
cancelled, closed, sold-out or out-of-window events. - Verify stale
cached pages cannot bypass server-side checks. - Revalidate public and
dashboard paths after publishing/status changes. - Ensure unpublishing
removes public discoverability without deleting registration records.

**Acceptance criteria** - Every status behaves consistently on direct
URL access and registration submission. - A visitor cannot register by
calling a server action directly when registration is closed.

------------------------------------------------------------------------

# 5. P1 -- Important security and feature improvements

## 5.1 Protect sensitive registration uploads

**Relevant area:** registration upload handling, Cloudinary
configuration, registration detail page and file links.

The tracker currently identifies registration attachment URLs as
public-delivery URLs. This is not suitable for identity documents or
other sensitive participant information.

Implement private/authenticated file delivery:

-   Store Cloudinary `public_id`, resource type, format and metadata
    needed for controlled retrieval.
-   Do not expose permanent public delivery URLs for sensitive uploads.
-   Generate short-lived signed delivery URLs on the server only after
    authorization.
-   Before returning a file, verify the signed-in user owns the event or
    has an authorized admin role.
-   Do not allow a participant to use a guessed registration ID to
    retrieve another participant's file.
-   Do not log signed URLs or sensitive answer contents.
-   Keep public event banners, logos and non-sensitive marketing images
    public if appropriate; do not make all media private unnecessarily.
-   Provide a migration/compatibility plan for existing uploaded files
    and old stored URLs.
-   If private delivery cannot be configured safely, disable sensitive
    file collection rather than silently storing public links.

**Acceptance criteria** - Unauthorized users cannot access registration
attachments. - Authorized organization owners can view files belonging
to their own event only. - Signed links expire. - Existing public event
images continue to load.

## 5.2 Add rate limiting and abuse protection

Add server-side rate limiting for: - Login attempts. - Organization
registration. - Public participant registration. - Registration
confirmation or lookup endpoints. - Upload endpoints. - Password reset
and email verification endpoints when added.

Requirements: - Use a shared/distributed rate-limit store suitable for
serverless deployment. Do not rely only on in-memory counters in Vercel
functions. - Configure limits by route and identity/IP strategy. - Use
trusted proxy headers correctly; do not trust arbitrary client-supplied
forwarding headers. - Return HTTP `429` with a safe retry message and
`Retry-After` where appropriate. - Do not leak whether an organization
email exists during login or password reset. - Add bot/spam protection
to public registration if abuse risk warrants it. - Keep limits
configurable through validated environment variables where practical. -
Add tests for below-limit, limit-reached and reset-window behavior.

Document any provider/service required for production rate limiting.

## 5.3 Add forgot-password and password-reset flow

Implement a secure organization/admin password reset flow.

Requirements: - Request reset using email. - Always return a generic
response that does not reveal account existence. - Generate a
cryptographically secure, single-use token. - Store only a hash of the
token. - Set a short expiration (for example, 30--60 minutes). - Consume
the token atomically; reject expired, already-used or invalid tokens. -
Never email a password or store plaintext reset tokens. - Validate the
new password with the existing password policy. - Invalidate or rotate
active sessions after password change where supported. - Rate-limit
reset requests. - Send email through the existing Resend abstraction. -
Do not break existing login or seeded development credentials.

Add tests for token expiration, reuse, invalid token, successful reset
and account-enumeration protection.

## 5.4 Add email verification (if time and assignment scope permit)

Implement verification for newly registered organizations:

-   Generate a secure single-use verification token and store its hash.
-   Expire the token.
-   Send a verification email through the existing email service.
-   Verify token server-side and atomically.
-   Prevent token replay.
-   Provide resend flow with rate limiting.
-   Decide and document whether unverified organizations can access the
    dashboard; if restricted, show a clear verification screen.
-   Do not break the seeded demo organization.
-   Keep email provider failure recoverable; do not create a state where
    the user cannot request another verification email.

Add tests for valid, invalid, expired and reused tokens.

## 5.5 Improve ticket category lifecycle

The tracker confirms add/edit functionality. Inspect whether category
deletion is missing.

If missing, implement safe deletion with these rules: - Only the owning
organization can delete a category. - A category with zero registrations
can be deleted. - A category with registrations must not be
hard-deleted. - If registrations exist, allow deactivation/archiving
instead; preserve the category name and relationship for historical
registrations. - Do not allow new registrations into an inactive
category. - Do not reduce category quantity below sold count. - Do not
delete the last usable category if the event is open for registration. -
Confirm destructive actions in the UI. - Revalidate event overview,
ticket editor and public page.

Add tests for deleting empty category, rejecting deletion with
registrations, archiving sold category and preventing new purchases on
archived category.

## 5.6 Harden event slug generation

The tracker reports slug collision suffixing. Verify it handles
concurrent requests, not only sequential collisions.

Requirements: - Keep a unique database index on slug. - Generate a
candidate slug and attempt insert/update. - Catch MongoDB duplicate-key
errors and retry with a new suffix a bounded number of times. - Do not
rely only on `findOne` followed by `create`, because concurrent requests
can race. - Preserve an existing public slug on ordinary event edits
unless the user explicitly changes it. - If a slug changes, decide
whether to retain a redirect/alias for the old URL or clearly invalidate
it. - Add tests for duplicate names, concurrent slug creation, retry
exhaustion and slug update.

## 5.7 Add event SEO and social sharing metadata

Implement event-specific metadata on the public event route.

Requirements: - Dynamic title and description from event data. -
Canonical URL based on the public event URL. - Open Graph title,
description, URL, type and image. - Twitter/X card metadata. - Use event
banner as social image when valid; otherwise use a safe default. -
Escape/normalize user-provided text and validate external URLs. - Do not
expose draft/cancelled event metadata to crawlers. - Add sensible
metadata for the main landing page and dashboard. - Verify generated
metadata in page source and a social preview debugger.

## 5.8 Improve CSV export scalability and safety

**Relevant area:**
`src/app/api/events/[eventId]/participants/export/route.ts`.

Preserve current authorization and formula-injection escaping. Improve
large dataset behavior:

-   Avoid loading every registration into one large in-memory array.
-   Use cursor/batched reads or a streaming response.
-   Keep stable ordering (for example, createdAt then `_id`).
-   Include participant identity, ticket category and dynamic answer
    columns.
-   Define behavior for fields added/removed after older registrations
    were submitted.
-   Escape CSV delimiters, quotes, line breaks and formula-leading
    characters (`=`, `+`, `-`, `@`, and relevant whitespace/control
    prefixes).
-   Set correct CSV content type and download filename.
-   Handle client disconnect and database cursor cleanup.
-   Add tests for empty exports, Unicode, commas, quotes, newlines,
    formula injection and large batches.
-   Do not silently truncate exports.

**Acceptance criteria** - Export is organization-owned and
event-owned. - Large exports do not require loading all records into
memory. - CSV opens correctly in common spreadsheet applications without
formula injection.

## 5.9 Add admin audit logs

Record security-sensitive administrative actions: - Organization
activated/deactivated. - Event taken down/cancelled. - Admin hard-delete
where allowed. - Other sensitive admin configuration changes.

Suggested fields: - Actor account ID and role. - Action name. - Target
type and target ID. - Timestamp. - Safe metadata describing the
change. - Request correlation ID where available.

Requirements: - Do not store passwords, tokens, signed URLs or full
participant answers. - Audit records should be append-only through
application code. - Only admins can view audit history. - Add filters by
action, actor, target and date. - Add pagination. - Add tests proving
organization accounts cannot read or write audit records.

------------------------------------------------------------------------

# 6. P2 -- Production hardening

## 6.1 Data integrity and database indexes

Review all Mongoose schemas and indexes against actual query patterns.

Verify: - Unique organization email index. - Unique event slug index. -
Registration unique compound index on `{ eventId, normalizedEmail }` or
the project's equivalent. - Registration list index on
`{ eventId, createdAt, _id }`. - Ticket category index on
`{ eventId, order }`. - Form field index on `{ eventId, order }`. -
Landing page unique index on `eventId`. - Any indexes needed for admin
filters and event status/date queries.

Requirements: - Normalize emails consistently before uniqueness checks
and writes. - Avoid duplicate indexes with the same key pattern. - Use
explicit index names where useful. - Ensure production index creation is
intentional and documented. - Do not drop indexes in production as part
of an automatic startup path. - Add a script or documented process for
checking index state. - Use a safe migration/backfill for any new
fields.

## 6.2 Registration and dynamic form schema history

Participants may register using a form version that later changes.

Requirements: - Preserve historical submitted answers even if an
organizer renames or removes a field. - Store a field snapshot or stable
field key/label/type metadata with each registration, or provide an
equivalent versioned form definition. - Do not reinterpret old answers
using only the current form schema. - Do not delete historical answer
data when a field is removed. - Ensure exports and participant detail
views can render historical labels. - Add tests for form field rename,
removal, reorder and type changes after registrations already exist.

## 6.3 Observability and error handling

Requirements: - Use structured server-side logs with a
request/correlation ID. - Log errors with safe context (route, action,
target IDs where appropriate). - Never log credentials, reset tokens,
email verification tokens, signed file URLs or sensitive participant
answers. - Return short, actionable user-facing errors. - Keep detailed
stack traces server-side only. - Add monitoring for failed email sends,
upload failures, registration failures and database connectivity. -
Provide a useful retry path for transient errors. - Avoid swallowing
errors or reporting success after a failed operation.

## 6.4 Email reliability

Review the existing Resend integration.

Requirements: - Keep provider logic in one email service module. - Use
validated `RESEND_API_KEY` and `EMAIL_FROM` environment variables. - Do
not call the email provider from browser code. - Handle provider
failures without losing a valid registration. - Store or log safe
delivery status and provider message ID if appropriate. - Avoid sending
duplicate confirmation emails on retried requests. - Use idempotency
where supported. - Keep email templates readable and mobile-friendly. -
Ensure development mode can use a sandbox sender and clearly documents
recipient restrictions. - Do not hardcode a real sender domain or API
key.

## 6.5 Upload hardening

The tracker reports that upload content signatures are already checked.
Preserve this and verify it.

Also ensure: - MIME type, extension, file signature and maximum size are
checked together. - SVG is rejected unless it is sanitized and
intentionally supported. - Filenames are generated server-side; do not
trust the uploaded filename as a storage path. - Upload routes enforce
authentication and ownership. - Registration attachment upload limits
are enforced cumulatively, not just per file. - Cloudinary
folders/public IDs are scoped by resource and organization. - Failed
database writes do not leave unnecessary uploaded assets; clean them up
where safe. - Add tests for spoofed MIME types, wrong signatures,
oversized files, unsupported formats and unauthorized uploads.

## 6.6 Performance

Review: - Server components for initial page data. - Pagination for
every potentially large list. - `.lean()` for read-only Mongoose queries
where appropriate. - Narrow projections rather than returning unused
fields. - Avoid N+1 queries on dashboard and participant views. - Add
indexes for actual sort/filter patterns. - Avoid fetching all
organizations/events/registrations for admin summaries. - Keep client
components and browser JavaScript minimal. - Optimize images and use
appropriate image dimensions. - Avoid unnecessary refetch/revalidation.

Do not add caching to private data unless cache keys and authorization
boundaries are correct.

------------------------------------------------------------------------

# 7. P3 -- UI/UX and accessibility polish

## 7.1 Responsive visual verification

The tracker says responsive layouts exist but visual verification is
incomplete.

Test every major flow at: - Mobile: `375px` width. - Tablet: `768px`
width. - Desktop: `1280px` width.

At minimum verify: - Login and organization registration. - Dashboard
overview. - Event list. - Event creation and edit. - Ticket category
editor. - Landing-page builder and preview. - Dynamic registration form
builder. - Public event page. - Participant form and success page. -
Participant table, filters and detail page. - Admin organizations and
events.

Check: - No horizontal overflow. - No clipped dialogs, dropdowns or
popovers. - Inputs and buttons fit the viewport. - Tables have a
deliberate mobile behavior (responsive columns, horizontal scroll or
card layout). - Sidebar becomes usable mobile navigation. - Sticky
headers do not cover content. - Drag-and-drop has keyboard/arrow
alternatives. - Long event names, organization names and participant
answers wrap safely.

Record actual viewport checks in `tracker.md`. Do not mark responsive
verification complete without checking the rendered application.

## 7.2 Accessibility

Verify: - Every input has a programmatic label. - Required fields are
announced and visibly marked. - Errors are connected to fields with
`aria-describedby`. - Dialogs have accessible titles and close
behavior. - Buttons have accessible names. - Keyboard focus is
visible. - Focus is managed correctly when dialogs open and close. -
Color contrast is sufficient. - Status is not communicated by color
alone. - Drag-and-drop controls have keyboard alternatives. - Form
submission and loading states are announced appropriately.

## 7.3 Consistent design system

Preserve the existing Tailwind CSS v4 and shadcn/ui requirement.

-   Use existing shared components and theme tokens.
-   Do not introduce new one-off CSS button/input/card implementations.
-   Keep the established indigo/violet brand and current visual
    language.
-   Reuse shared form, table, dialog, alert, badge and empty-state
    components.
-   Keep spacing and border radius consistent.
-   Do not redesign already approved screens without a usability reason.

------------------------------------------------------------------------

# 8. Automated test plan

Add or complete tests using the testing tools already present in the
repository. Do not add a second test framework unless necessary.

## 8.1 Unit tests

Cover: - Slug normalization and collision retry. - Registration code
generation. - Dynamic Zod schema generation. - Ticket/event capacity
predicates. - Registration date-window logic in the configured
timezone. - CSV cell escaping. - File type/signature/size validation. -
Rate-limit policy. - Password reset token hashing and expiry. - Email
verification token hashing and expiry.

## 8.2 Integration tests

Cover: - Organization registration and duplicate email. - Login and
inactive organization rejection. - Event create with all required
related records. - Event creation rollback after injected failure. -
Ticket add/edit/archive/delete safeguards. -
Publish/unpublish/close/cancel lifecycle. - Dynamic registration form
validation. - Successful participant registration. - Duplicate email
rejection. - Concurrent last-seat reservation. - Registration
rollback/transaction abort. - Participant search, filters and
pagination. - CSV authorization and content. - Private file
authorization. - Admin organization activation/deactivation. - Admin
event takedown and audit record creation.

## 8.3 End-to-end smoke test

Automate or manually execute the full assignment journey:

1.  Register an organization.
2.  Sign in.
3.  Create an event.
4.  Add media and event details.
5.  Add at least two ticket categories.
6.  Build a dynamic registration form.
7.  Build and preview the landing page.
8.  Publish the event.
9.  Open its public URL in a logged-out browser.
10. Register as a participant.
11. Confirm success page and email behavior.
12. Download/verify QR ticket.
13. Sign in as organizer.
14. View participant details.
15. Search and filter participants.
16. Export CSV and verify its contents.
17. Close registrations and confirm new registration is rejected.
18. Sign in as admin and verify organization/event management.
19. Confirm cross-organization access is denied.

Document which steps are automated and which are manual.

------------------------------------------------------------------------

# 9. Deployment and submission checklist

## 9.1 Environment configuration

Verify `.env.example` contains placeholders only. Document each variable
and whether it is required.

Likely variables include: - `MONGODB_URI` - `AUTH_SECRET` - `AUTH_URL`
or the version-appropriate Auth.js URL configuration -
`NEXT_PUBLIC_APP_URL` - `RESEND_API_KEY` - `EMAIL_FROM` - Cloudinary
credentials - Admin seed credentials, if the seed process requires
them - Rate-limit provider credentials, if a distributed provider is
selected

Rules: - Never commit `.env.local`. - Never put private credentials in
`NEXT_PUBLIC_*`. - Validate required variables at startup using the
existing environment schema. - Do not print secret values in logs. -
Rotate any credential that was accidentally exposed.

## 9.2 Production deployment verification

Deploy the current application to the chosen host and verify: -
Production build succeeds. - MongoDB Atlas network access is configured
for the deployment environment. - Database user has least-privilege
access. - Auth.js secret and URL configuration are correct. - Cloudinary
uploads work from production. - Resend sender/domain is verified for
production delivery. - Public event URLs use the production domain. -
Registration and email confirmation work. - Private attachment delivery
is protected. - Rate limiting uses a shared store. - Error logs do not
expose secrets or personal data.

Do not use `0.0.0.0/0` as a casual database configuration. If broad
Atlas IP access is temporarily required for a serverless deployment
without static egress, use strong database credentials, least-privilege
database permissions and document the exposure. Prefer supported static
egress or private networking when available.

## 9.3 Required hiring-assignment deliverables

-   GitHub repository URL and accessible reviewer permissions.
-   README with stack rationale, setup, `.env.example`, database/ER
    diagram, test credentials, completed/skipped features, known issues
    and assumptions.
-   Live deployment URL, if available.
-   3--5 minute demo video showing the complete organizer-to-participant
    journey.
-   Honest list of features not completed.
-   Meaningful Git history; do not fabricate commits.

------------------------------------------------------------------------

# 10. Implementation sequence

Follow this sequence. Do not work on all tasks in parallel if they
modify the same workflows.

  -----------------------------------------------------------------------------------
                  Order Task                 Priority         Completion evidence
  --------------------- -------------------- ---------------- -----------------------
                      1 Install dependencies P0               Saved command results
                        and run baseline                      
                        lint/test/build                       

                      2 Audit current code   P0               Gap list with file
                        against this                          references
                        document and tracker                  

                      3 Fix event creation   P0               Failure-injection tests
                        atomicity/cleanup                     

                      4 Harden registration  P0               Concurrency and
                        transaction and                       rollback tests
                        capacity consistency                  

                      5 Audit server-side    P0               RBAC action/API tests
                        organization/admin                    
                        authorization                         

                      6 Verify event status  P0               Status matrix tests
                        and public                            
                        registration rules                    

                      7 Protect sensitive    P1               Unauthorized access
                        registration uploads                  tests

                      8 Add distributed rate P1               Rate-limit tests
                        limiting                              

                      9 Add safe password    P1               Token lifecycle tests
                        reset                                 

                     10 Add email            P1               Verification tests
                        verification if                       
                        compatible with                       
                        assignment                            

                     11 Add safe ticket      P1               Historical registration
                        category                              tests
                        archive/delete                        

                     12 Harden concurrent    P1               Duplicate-key retry
                        slug collision                        tests
                        handling                              

                     13 Add event SEO and    P1               Metadata inspection
                        social metadata                       

                     14 Stream/batch CSV     P1               Large export tests
                        export                                

                     15 Add admin audit logs P1               Admin-only audit tests

                     16 Review indexes,      P2               Schema/test evidence
                        historical form                       
                        schema and                            
                        observability                         

                     17 Verify responsive    P3               Viewport
                        and accessibility                     checklist/screenshots
                        behavior                              

                     18 Deploy and run       P0               Live URL and smoke
                        production smoke                      results
                        test                                  

                     19 Record demo video    P0               Submission links
                        and finalize                          
                        README/tracker                        
  -----------------------------------------------------------------------------------

------------------------------------------------------------------------

# 11. Definition of done

A task is complete only when all applicable conditions are met:

-   Code is implemented in the existing architecture.
-   Server-side validation and authorization are present.
-   Relevant tests are added or updated.
-   Tests pass locally or the environment blocker is recorded honestly.
-   Lint and TypeScript checks pass.
-   Production build passes.
-   UI has loading, empty, success and error states where applicable.
-   Mobile behavior is checked where the task affects UI.
-   No secrets or sensitive personal data are logged or committed.
-   `tracker.md` and `README.md` reflect the actual state.
-   No unrelated existing feature has regressed.

## Final status format

Use this format in the final response:

  ----------------------------------------------------------------------------
  Area                         Status                  Evidence
  ---------------------------- ----------------------- -----------------------
  Event creation consistency   Complete / Partial /    Test names and result
                               Blocked                 

  Registration consistency     Complete / Partial /    Test names and result
                               Blocked                 

  Authorization                Complete / Partial /    Test names and result
                               Blocked                 

  Private uploads              Complete / Partial /    Access-control test
                               Blocked                 

  Rate limiting                Complete / Partial /    Test/configuration
                               Blocked                 

  Password reset               Complete / Partial /    Token tests
                               Blocked                 

  Email verification           Complete / Partial /    Token tests
                               Blocked                 

  Ticket lifecycle             Complete / Partial /    Test names and result
                               Blocked                 

  Slug collision handling      Complete / Partial /    Concurrency test
                               Blocked                 

  SEO/social metadata          Complete / Partial /    Metadata evidence
                               Blocked                 

  CSV export                   Complete / Partial /    Large export test
                               Blocked                 

  Admin audit logs             Complete / Partial /    Authorization test
                               Blocked                 

  Responsive/accessibility     Complete / Partial /    Viewport/checklist
                               Blocked                 evidence

  Lint/typecheck/tests/build   Pass / Fail / Not run   Exact command output

  Deployment/demo              Verified / Pending      Actual links
  ----------------------------------------------------------------------------

**Do not report a percentage increase or mark all work complete merely
because code was generated. Report only verified outcomes.**

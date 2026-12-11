# Implementation Plans

Status values: **Pending**, **In progress**, or **Complete**. Plans that have only been documented and not implemented are marked **Pending**.

## Instructions for All Plans

- After completing any task, return **only** the Git commit message in your final response—do not include any explanation, summary, or extra text.
- Before coding any implementation plan, read `README.md`, the relevant `docs/` pages, and applicable local instructions; inspect the current code path the change will affect.
- After implementing a plan, update the relevant documentation to reflect the actual resulting code structure and flow. Do not leave docs describing the old behavior.
- After code changes, run `pnpm format` and `pnpm lint`. Resolve issues and rerun as needed until both commands finish successfully with no errors.
- Prepare a concise Git commit message only after implementation, documentation updates, and both required commands are complete and clean. This instruction requires preparing the message; it does not by itself authorize creating a commit.

The current code structure and important application flows must be documented in `README.md` and relevant pages under `docs/`. Record verified facts about route areas, server/client boundaries, data models, and key request/action flows; do not document assumptions as facts.

## Plan 01 — Pre-Publish Review

**Status:** Complete

### Goal

Require an organizer to explicitly review the current event setup before publishing. Opening the Review page alone does not count as a completed review.

### Behavior

- Add an explicit **Mark review complete** action on the Review page.
- The server verifies event ownership and existing publish-readiness checks before recording the review.
- A successful review records the reviewer and review time.
- Saving any setup step after review makes that review stale; the organizer must review again before publishing.
- The publish server action rejects publishing when setup is incomplete or the review is stale.
- All pages and navigation links remain accessible; only the publish operation depends on review completion.

### Database impact

Use the existing Event document. Store the current setup revision and the revision that was reviewed, along with reviewer and timestamp. Every successful setup save increments the setup revision. Review is current when the reviewed revision matches the current setup revision.

No new collection or destructive migration is planned. Existing events have no review history, so they require a fresh review before their next publish.

### Acceptance criteria

- Visiting Review does not mark it complete.
- An explicit successful review records the current setup revision.
- Any later setup save invalidates the previous review.
- The publish server action blocks an incomplete or stale review.
- Navigation to every setup page remains available.

## Plan 02 — Setup Step Completion Status

**Status:** Complete

### Goal

Keep each setup step in one of two statuses: `pending` or `completed`. Show the existing checkmark only for `completed`; keep the normal step number/style for `pending`.

### Scope

Apply these statuses only to the step progress shown on event setup pages. Do not add status icons, labels, or other progress changes to the sidebar.

### Steps and completion rules

- **Details:** completed after event creation or a successful Details save.
- **Media:** completed after a successful Media save.
- **Tickets:** completed after a successful ticket category save, add, archive, restore, or delete.
- **Registration form:** completed after a successful form save.
- **Landing page:** completed after a successful landing page save.
- **Review:** completed only when Plan 01's review is current and readiness passes.
- **Publish:** completed when the event has been published.

Opening a page or moving forward in the flow does not complete a step. A failed save does not newly complete it. A previously completed step stays completed while the user navigates; successful changes update its saved status.

### Database impact

Store step completion flags in the existing Event document and update them from successful server save actions. Initialize new events with Details completed after creation and other user-editable setup steps pending, even when default records are created automatically.

For existing events without saved progress metadata, initialize status from their currently persisted data/readiness when first read or saved. Past explicit-save history cannot be reconstructed because it was not tracked.

No new collection or destructive migration is planned. The Review step uses Plan 01's reviewed revision instead of a separate duplicate flag.

### Implementation sequence

1. Add optional step-status fields to the Event model and initialize them for new events.
2. Set the matching step to `completed` only after a successful save action.
3. Return the persisted statuses from the organization-scoped `getOwnedEventSetupProgress` server query.
4. Render a checkmark only for `completed`; keep pending steps in their normal numbered style.
5. Refresh progress after successful saves, review, and publish.
6. Keep page layout, active-step styling, sidebar behavior, and unrestricted navigation unchanged. Progress status appears only in the page step progress.

### Acceptance criteria

- Steps do not become checked just because the user navigates past them.
- Successful saves persist completion across navigation and refresh.
- Failed saves do not newly complete a step.
- Pending steps retain the existing appearance and number.
- Completed steps show the checkmark.
- The sidebar remains unchanged; no step status is shown there.
- No page or setup navigation link is locked.

## Plan 03 — Shared Progress State Across Event Pages

**Status:** Complete

### Goal

Keep the setup progress visible and responsive while moving between an event's pages, without reloading progress data on every page change.

### Approach

- Use a shared layout for the dynamic event workspace (`/dashboard/events/[eventId]`), not the parent events layout that also wraps the event list and create-event page.
- Load the event's persisted step statuses when its workspace opens and keep them in a shared client provider mounted by that layout.
- Determine the active step from the current route while preserving the same provider and progress component across nested page navigation.
- After a successful save, update the shared status from the save result (or a targeted status refresh). Do not fetch statuses just because the user changed pages.
- When the selected event changes, load that event's statuses once.
- Keep the sidebar unchanged and keep every page link available.

### Acceptance criteria

- Progress does not flash back to numbered pending steps during navigation between pages of the same event.
- Switching between the event's pages does not trigger a full progress-status fetch each time.
- Successful saves update the visible progress promptly.
- Opening a different event loads its own progress.
- The sidebar and navigation access remain unchanged.

## Plan 04 — Block Saving Forms with Missing Required Fields

**Status:** Complete

### Goal

Do not save a form when any required field is empty or invalid. This should apply to all relevant forms, not only event setup.

### Behavior

- Validate required fields before starting a save request.
- Keep the user on the current form and show a clear error beside each missing or invalid field.
- Do not call the persistence action when client validation fails.
- Validate again in the server action before writing to the database; client-side validation alone is not sufficient.
- Leave optional fields optional.
- Mark a setup step completed only after server validation passes and the save succeeds.

### Implementation sequence

1. Review all forms and identify required fields from their schemas and product rules.
2. Make client validation and required indicators match those rules.
3. Ensure each server action rejects missing/invalid required values before any database write.
4. Return field-level errors so the form can show which values need attention.
5. Verify that invalid submissions do not modify stored data or mark setup progress completed.

### Acceptance criteria

- A form with a missing required value cannot be saved.
- The missing field is identified clearly and remains editable.
- Server-side validation rejects the same invalid submission even if browser validation is bypassed.
- Optional fields do not block saving.
- Failed validation leaves saved data and progress status unchanged.

## Plan 05 — Project-Wide Database Read Caching

**Status:** Pending

### Goal

Reduce repeated database reads where cached data is safe and useful. Do not cache every page indiscriminately.

### Audit findings

- `next.config.ts` does not currently enable Next.js Cache Components.
- `React.cache()` in the event query helpers deduplicates reads within a server request; it is not a persistent cross-request cache.
- The public events page, organizer dashboard, event list/options, event overview, and public event page are the strongest candidates for selective caching.
- Registration, participant, account, and file-access flows contain sensitive or rapidly changing data and should remain uncached unless a specific safe design is approved.

### Priority areas

1. **Published events list** (`src/server/queries/public-events.ts`): cache public event descriptions and invalidate when events are published, unpublished, edited, or deleted.
2. **Organizer dashboard summary** (`src/server/queries/dashboard.ts`): cache organization-scoped counts and event summaries for a short period. Keep recent registration names/emails out of the same cached payload.
3. **Organizer event list and sidebar options** (`src/server/queries/events.ts`): cache event names/options per organization and invalidate after event creation, rename, or deletion. Registration counts should stay fresh or use a very short lifetime.
4. **Event overview** (`src/server/queries/event-management.ts`): consider per-event summary/chart caching and invalidate after registrations, ticket changes, or event edits.
5. **Public landing page** (`src/server/queries/landing-pages.ts`): cache stable event/landing content separately from ticket availability and remaining-seat counts, which must stay current.
6. **Admin summary** (`src/server/queries/admin.ts`): consider a short cache for aggregate totals; profile paginated lists before adding caching.

### Keep uncached

- Registration reservation, duplicate-registration checks, and ticket availability used to accept a registration.
- Participant lists, participant details, exports, and uploaded-file access.
- Authentication, password reset, and private account data unless a separately reviewed, tenant-scoped cache design is introduced.

### Cache and invalidation approach

- Enable the installed Next.js version's Cache Components deliberately, with its required configuration; do not turn on caching for all routes by default.
- Cache selected data-level query functions with explicit lifetimes and tags.
- Perform authentication and authorization before calling cached data functions, and include `organizationId` or `eventId` in their arguments/cache keys.
- Invalidate the relevant tags after the server actions that mutate those records. Use immediate invalidation where a saved dashboard must reflect the change right away; use stale-while-revalidate only for content where a brief delay is acceptable.
- Convert Mongoose results into simple serializable DTOs before caching.

### Redis decision

Do not add Redis initially. Next.js's built-in in-memory cache is sufficient for a single server instance. Consider a shared Redis-backed cache handler only if production runs multiple server instances and the cache must be shared between them, or measured load shows the built-in cache is insufficient.

### Implementation sequence

1. Measure representative database reads and response times before changing caching behavior.
2. Enable Cache Components and verify the app's routes/auth behavior against the installed Next.js documentation.
3. Add tagged caching to the highest-value safe reads, starting with public event content and organization-scoped summaries/options.
4. Add mutation-specific invalidation for publish/unpublish, event edits, ticket/form/landing saves, and registrations where cached values depend on them.
5. Keep live availability and sensitive registration data uncached.
6. Re-measure database reads, latency, and stale-data behavior before expanding to medium-priority areas or adding Redis.

### Acceptance criteria

- Repeated safe reads avoid unnecessary database queries.
- Cached organization data is isolated by organization/event identifiers.
- Relevant mutations invalidate or update affected cache entries.
- Registration availability and private participant data remain current and access-controlled.
- No Redis dependency is added without a measured multi-instance or capacity need.

## Plan 06 — Require Registration Capacity and Window

**Status:** Complete

### Goal

On the Event Media / Registration and media form, require an event-wide maximum registration limit and the registration opening and closing date/time values.

### Required fields and rules

- **Maximum registrations:** required positive whole number; the empty/“No event-wide limit” option is not valid under this requirement.
- **Registration opens:** date and time are both required.
- **Registration closes:** date and time are both required.
- Interpret and store the values consistently in IST.
- Closing date/time must be later than opening date/time.
- Maximum registrations must not be lower than registrations already received.
- Update the helper text and placeholders so they no longer say these values may be left blank.

### Validation and enforcement

- Mark each required field in the UI and apply browser-level required attributes where the custom date/time controls support them.
- Update the shared event validation schema so blank, malformed, non-positive, or non-integer values are rejected.
- Enforce the same validation in event create/update server actions before writing to the database; client-side validation is not authoritative.
- Enforce the saved registration window and capacity in the server-side reservation/registration path so registrations outside the window or above capacity are rejected.
- A failed validation must not save the form or mark its setup step completed.

### Existing data and rollout

The current event model allows these values to be empty, so existing events may lack them. Before making the server rule mandatory, audit existing events and define a safe backfill or owner-update flow. Do not invent registration opening/closing times silently. Ensure currently published events are handled deliberately so deployment does not unexpectedly block their registrations.

No new collection is needed. This may require tightening Mongoose field validation after legacy records are handled; the fields already exist in the Event document.

### Implementation sequence

1. Audit current event records for missing capacity/opening/closing values and confirm the legacy rollout rule.
2. Update labels, required indicators, input attributes, placeholders, and helper text on the Media form.
3. Require and validate the values in the shared event schema and server create/update actions.
4. Enforce registration window and capacity in the server reservation flow, including race-safe capacity checks.
5. Tighten model validation after legacy data is addressed.
6. Verify missing or invalid values are rejected by both the UI and server, and valid IST windows save and gate registration correctly.

### Acceptance criteria

- The form cannot save without maximum registrations and both opening/closing date-time pairs.
- The server rejects missing and invalid values even if client validation is bypassed.
- Close must be after open, and maximum registrations must be a positive integer not below the existing registration count.
- Registration is rejected before opening, after closing, and once capacity is reached.
- Existing published events do not unexpectedly stop accepting registrations during rollout.

## Plan 07 — Keep Ticket Categories and Capacity Valid

**Status:** Complete

### Goal

Require at least one active ticket category for every event and keep ticket capacity within the event-wide maximum registration limit.

### Ticket lifecycle behavior

- Preserve the existing delete/archive rules: a category with registrations cannot be deleted; it can be archived so no new attendees can select it while existing registrations remain valid.
- A category without registrations may be deleted under the current delete rules.
- Do not allow deleting or archiving a category if that operation would leave the event with zero active ticket categories.
- Do not allow archiving the final active category. The organizer must activate or add another category first.
- Keep each active category's quantity a positive whole number and never lower it below its sold count.

### Capacity rules

- The sum of quantities for active ticket categories must not exceed the event-wide maximum registrations from Plan 06.
- When editing or adding a category, calculate the remaining event-wide capacity and show it to the organizer before save.
- Reject a save if the requested quantity makes active ticket capacity exceed the event-wide maximum.
- Do not lower the event-wide maximum below registrations already received; do not lower a ticket quantity below tickets already sold.
- Enforce these constraints in server actions using current database values, not only in the UI. Handle concurrent category updates so two saves cannot both consume the same remaining capacity.

### Existing data and rollout

Audit events for zero active ticket categories, ticket quantities below sold counts, or aggregate active ticket quantities above the event-wide maximum. Resolve these conditions before enforcing the constraints. Coordinate with Plan 06's required event-wide maximum and its legacy data backfill; do not silently delete categories or change organizer capacity values.

No new collection is needed. Existing ticket category and registration records remain in place.

### Implementation sequence

1. Confirm event-wide maximum registration values are present under Plan 06.
2. Add UI guidance and validation for the active-category minimum, sold-count floor, and remaining event-wide capacity.
3. Keep delete/archive behavior, but block deletion or archival that would leave no active category.
4. Add server-side checks for all add, save, delete, archive, restore, and capacity-update actions.
5. Make capacity checks concurrency-safe and return clear field/action errors when a rule would be violated.
6. Keep publish-readiness validation aligned with the same rules.

### Acceptance criteria

- An event cannot end up with zero active ticket categories.
- A ticket category with registrations cannot be deleted; it can be archived when at least one other active category remains.
- Ticket category quantity cannot be below its sold count.
- Total active ticket capacity cannot exceed the event-wide maximum registrations.
- Event-wide maximum cannot be set below registrations already received.
- UI and server enforce the same rules, including concurrent saves.

## Plan 08 — Require Landing Page Section Headings

**Status:** Complete

### Goal

Require a non-empty heading for every landing page section that has a Section heading field.

### Behavior and validation

- Mark each Section heading input as required in the Landing page builder.
- Reject blank or whitespace-only headings and show an inline error beside the section.
- Apply trimming and the same required rule in the landing-page validation schema and server save action; client validation alone is not sufficient.
- Do not save an invalid landing page or mark its setup step completed.
- Preserve the existing default headings for newly created sections.
- Remove the **Preview** button from the Landing page builder.

### Existing data

Audit saved landing-page sections for missing or blank headings. Before enforcing the server rule, backfill a sensible heading from the section's existing display label/type where possible; do not remove sections or overwrite non-empty organizer-provided headings.

No new database collection or field is needed; this tightens validation of the existing section title data.

### Acceptance criteria

- Every editable section heading is visibly required.
- Blank and whitespace-only headings cannot be saved through the UI or directly through the server action.
- Validation identifies the section whose heading needs correction.
- The Landing page builder no longer displays a Preview button.
- Existing non-empty headings are preserved, and missing legacy headings are handled before strict validation is enabled.

## Plan 09 — Remove Navigation-Only Cancel Buttons

**Status:** Complete

### Goal

Remove page-level Cancel buttons whose only behavior is navigating back or away from the current page and which do not perform a distinct cancellation action.

### Scope

- Review all application pages for Cancel buttons that simply link to a previous page, overview, dashboard, or other route.
- Remove those navigation-only buttons; do not replace them with another redundant back link.
- Keep meaningful navigation such as breadcrumbs, sidebar links, page tabs, and explicit Back links where they provide useful navigation.
- Keep Cancel buttons inside dialogs when they close the dialog or abandon that dialog's in-progress action.
- Keep domain actions such as cancelling an event; those are not navigation-only Cancel buttons.

### Acceptance criteria

- No page-level Cancel button remains if it only navigates away.
- Dialog Cancel behavior and event-cancellation actions remain available.
- Other page navigation remains accessible and unchanged.

## Plan 10 — Preview and Review Gate Before Publishing

**Status:** Completed

### Goal

Let organizers preview the public event page from the Publish page, and allow publishing only after the explicit review step is complete.

### Behavior

- Add a **Preview** button alongside **Publish event** on the Publish page. It opens the public event page in preview mode before publication, without making the event public.
- Keep the Landing page builder free of its Preview button as specified in Plan 08; the pre-publish preview is available from the Publish page.
- Require the event's review status from Plan 01 to be completed before the publish action can succeed. Enforce this in both the UI and the server publish action so a direct request cannot bypass the review gate.
- Remove the Publish page's field-by-field required-field/readiness error list and its associated edit links. The Publish page checks only whether the review step is complete; it does not repeat form-field validation there.
- Keep required-field validation on the relevant forms and setup pages, where organizers enter and correct that data.
- Show a clear review-incomplete message and a link to the Review page when publishing is attempted before review is complete.
- Allow permanent event deletion only when the event has no registrations. If it has one or more registrations, prevent deletion and allow archiving instead; enforce the rule in both the UI and server action.

### Acceptance criteria

- A Preview button appears beside the Publish event button and can show the event before publication.
- Previewing does not publish or otherwise expose the draft as a public event.
- Publishing is blocked until the review is marked complete, in both UI and server logic.
- The Publish page no longer lists individual missing fields or links to edit them; it reports only review status.
- The required-field validation on the data-entry pages remains in effect.
- An event with registrations cannot be deleted and can be archived; an event without registrations can be deleted.

## Plan 11 — Change Password from Profile

**Status:** Pending

### Goal

Give both admin and organization accounts a password-change option in Profile, using the same token-based email reset-link flow already used for password reset during login.

### Behavior

- Before changing code, inspect the existing login password-reset flow, including how it creates and validates the reset token, builds and sends the reset URL, enforces expiry/rate limits, and updates the password.
- Add a password-change entry point to the Profile page for both admin and organization users. It sends a reset link to the account's registered email, using the existing token-based reset URL mechanism and its established behavior.
- Do not use an OTP or introduce a separate email verification mechanism.
- The user follows the emailed link to set and confirm a new password. Validate the token and update the correct account through the backend using the same security rules as the existing reset flow.
- Reuse the existing password policy, token expiry, and rate limits; avoid duplicating the reset-token implementation if the current flow supports reuse.
- Return a clear success or error message and do not expose whether another account/email exists.

### Acceptance criteria

- Admin and organization users can change their password from Profile.
- The account's registered email receives a token-based reset URL using the existing login reset flow.
- The password changes only after a valid, unexpired token and server-side password validation.
- Admin and organization accounts both use this same flow; no OTP or separate verification mechanism is added.

## Plan 12 — Expand the Admin Dashboard

**Status:** Pending

### Goal

Make the platform admin dashboard more informative, with useful platform-wide metrics and trends that help an administrator understand current activity at a glance.

### Scope

- Review the existing admin dashboard data and available platform records, then define a compact set of useful metrics beyond the current organization, event, and registration totals.
- Consider organization status and growth, event status and publishing activity, and registration trends over time where the underlying data supports them.
- Add a shadcn/ui chart when it makes a time-based trend or comparison easier to understand; keep summary totals as clear metric cards.
- Add useful loading, empty, and error states, and make dashboard sections responsive across screen sizes.
- Source metrics from authorized server-side queries and keep organization-specific/private data out of platform-wide views unless the admin role is authorized to see it.
- Keep counts and charts consistent with the app's current definitions of active organizations, published events, and registrations.

### Acceptance criteria

- The admin overview communicates more useful platform activity than the current four totals and one published-event sentence.
- Any chart uses real persisted data, has clear labels/time ranges, and has an accessible non-chart summary.
- Empty, loading, and query-error states are understandable.
- Metrics respect admin authorization and do not expose unrelated sensitive organization data.
- Dashboard layout remains usable on narrow and wide screens.

## Plan 13 — Use Page-Specific Loading States

**Status:** Complete

### Goal

Replace the same generic loading design used across pages with loading states that match each page's content and layout.

### Scope

- Audit route-level and component-level loading fallbacks across the application and identify where one generic loading screen is reused.
- Provide a loading state shaped like the page being loaded: for example, metric-card and chart placeholders for dashboards, table rows for list pages, and form-shaped placeholders for editing pages.
- Reuse shared skeleton primitives and visual tokens where helpful, while allowing each page or route group to compose the appropriate layout.
- Preserve the existing page shell and navigation during route transitions where the framework supports it; avoid unnecessary full-screen layout flashes.
- Include accessible loading announcements and respect reduced-motion preferences for any animation.
- Keep loading states visually consistent with the final page's spacing and responsive behavior.

### Acceptance criteria

- Each page or route group has a loading state that reflects its expected content rather than showing the same generic design everywhere.
- Shared skeleton primitives remain visually consistent with the app's design system.
- Route transitions do not unnecessarily replace stable shared navigation or layout.
- Loading states work on narrow and wide screens, announce loading accessibly, and do not require motion to understand.

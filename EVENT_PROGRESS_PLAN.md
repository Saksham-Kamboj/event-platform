# Implementation Plans

## Plan 01 — Pre-Publish Review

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
3. Return the persisted statuses from an organization-scoped server action.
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

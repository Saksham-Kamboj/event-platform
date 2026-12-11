# Public event registration workflow

## What this workflow is

This is the visitor journey from opening a published event page to submitting a registration and receiving a confirmation pass.

## Purpose

The workflow collects the attendee’s required identity fields, configured event-specific answers, and a free ticket-category selection. Server-side validation and atomic capacity reservation protect the event and category limits.

## Features and roles

- Public event content, configured landing-page sections, active ticket categories and registration form.
- Required and optional fields across text, email, phone, number, choice, date and file types.
- Duplicate-email prevention per event, event/ticket capacity and date-window checks.
- Unique registration code, success route, QR ticket, print/download affordance, and optional confirmation email.

Visitors register without signing in. Event owners configure the event in the dashboard.

## Entry points and dependencies

| Entry                                                                                                 | Responsibility                                              |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `src/app/event/[slug]/page.tsx`                                                                       | Public event route and status-dependent rendering           |
| `src/components/landing/landing-page-renderer.tsx`                                                    | Landing display and registration dialog                     |
| `src/components/forms/registration-form.tsx`, `registration-field-input.tsx`                          | Dynamic visitor form                                        |
| `src/server/actions/registrations.ts`                                                                 | `registerParticipant` action and validation/upload sequence |
| `src/server/services/registration-reservation.ts`                                                     | Capacity, duplicate and persistence workflow                |
| `src/server/services/registration-form-history.ts`                                                    | Form snapshots and answer display/export columns            |
| `src/server/queries/public-events.ts`, `registration-forms.ts`, `ticket-categories.ts`                | Public data reads                                           |
| `src/app/event/[slug]/success/[code]/page.tsx`, `src/components/public-event/print-ticket-button.tsx` | Confirmation pass                                           |
| `src/models/registration.ts`, `event.ts`, `ticket-category.ts`                                        | Persisted registration and capacity                         |

Integrations include optional Cloudinary private file storage, optional SMTP email, QRCode rendering, MongoDB/Mongoose, and Zod.

## Execution sequence

```mermaid
flowchart TD
    A[Visitor opens /event/slug] --> B[Load event, landing page, fields and categories]
    B --> C{Status is public?}
    C -->|Draft or missing| D[404/unavailable]
    C -->|Cancelled| E[Show cancellation notice]
    C -->|Published or closed| F[Render event page]
    F --> G{Published and registration currently open?}
    G -->|No| H[Show event without active registration]
    G -->|Yes| I[Select free ticket and fill dynamic form]
    I --> J[registerParticipant validates slug, rate limits and Zod form]
    J --> K{Valid fields/files and limits?}
    K -->|No| L[Return a field or availability error]
    L --> I
    K -->|Yes| M[Upload optional files and build answer object]
    M --> N[Reserve ticket and event capacity; reject duplicate email]
    N --> O{Reservation and record save succeed?}
    O -->|No| P[Rollback when needed; clean uploaded files; return error]
    O -->|Yes| Q[Save registration, code and form snapshots]
    Q --> R[Send optional confirmation email and store delivery status]
    R --> S[Redirect to success route and display QR pass]
```

## Request, validation and persistence

The visitor submits a `FormData` payload containing `ticketCategoryId` and values keyed by the current form-field keys. Checkbox values are collected as arrays. File controls submit browser `File` values. `RegistrationForm` runs client-side `createRegistrationSchema(fields)` validation (`noValidate`) before invoking the server action and displays inline errors beside each missing or invalid required field (including `ticketCategoryId`), leaving optional fields optional. The server action is a Next.js Server Action, not a REST endpoint: `registerParticipant(slug, previousState, formData)` returns `{ error, fieldErrors? }` for recoverable failures and redirects on success.

`validateRegistrationSubmission` validates the slug, applies an IP/event rate limit, loads a `PUBLISHED` or `CLOSED` event, and then rejects statuses that do not accept registrations. It loads the current fields and validates `createRegistrationSchema(fields)`. It checks aggregate uploaded size (5 MB total), file signatures, and an IP/event/email rate limit. The identity values (`name`, `email`, `phone`) and selected category are required by the form schema.

After validation, optional files are uploaded and represented in `answers` by stored references. `reserveRegistration` then checks availability and duplicate email, atomically increments the selected category's `soldCount` and event's `registrationCount`, and creates a Registration with the chosen category, unique code, normalized lowercase email, custom `answers`, and `formFieldSnapshots`. It uses a MongoDB transaction when possible. If transactions are unsupported it falls back to conditional atomic updates with rollback on failure. Unique indexes on registration code and event/email provide a final collision guard.

The action attempts confirmation mail and records one of `PENDING`, `SENT`, `FAILED`, or `NOT_CONFIGURED` as `confirmationEmailStatus`. Successful registration redirects to `/event/<slug>/success/<code>`, whose page loads the registered pass. QR data represents the registration code; the page provides the pass display and print/download control.

## Business rules and errors

- Only `PUBLISHED` events accept submissions. `CLOSED` events can remain publicly viewable but do not accept registrations. `CANCELLED` events show a notice; drafts are unavailable.
- The public event page (`/event/[slug]`) checks `registrationStart`, `registrationEnd`, and remaining seats to disable active registration outside the scheduled window or when capacity is exhausted.
- Registration start/end timestamps and event status are checked again during reservation; category quantity and event maximum are guarded by conditional database updates, while legacy published events without saved window/capacity fields remain tolerated during rollout.
- Duplicate email is scoped to an event and has both a pre-check and unique database index.
- Text, email, phone, numeric bounds, option membership, date, and required rules are derived from each saved field schema.
- Files are limited to PDF/JPG/PNG/WebP; content signatures are checked, and aggregate size cannot exceed 5 MB. Uploaded files are removed if later reservation fails.
- If MongoDB transaction support is unavailable, rollback is attempted after a failed non-transactional reservation; rollback failures are logged.
- Email delivery is optional; a mail failure does not undo a successful registration.
- Capacity errors, duplicate email, invalid fields, rate limits, invalid file contents, and persistence errors return action messages rather than success redirects.

## Important files

| File                                                                        | Responsibility                                                  |
| --------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `src/server/actions/registrations.ts`                                       | Input validation, uploads, reservation call, email and redirect |
| `src/server/services/registration-reservation.ts`                           | Capacity-safe reservation and rollback                          |
| `src/lib/validations/registration-form.ts`, `src/lib/validations/errors.ts` | Field validation, answer extraction and field errors            |
| `src/server/services/registration-form-history.ts`                          | Historical field snapshots                                      |
| `src/server/uploads/registration-files.ts`                                  | Private Cloudinary files and signature checks                   |
| `src/app/event/[slug]/page.tsx`                                             | Public event page                                               |
| `src/app/event/[slug]/success/[code]/page.tsx`                              | Registration pass                                               |
| `src/models/registration.ts`                                                | Registration record and indexes                                 |

## Screenshots

<!-- Add screenshot here: screenshots/public-event.png -->

<!-- Add screenshot here: screenshots/registration-form.png -->

<!-- Add screenshot here: screenshots/registration-success-qr.png -->

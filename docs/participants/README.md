# Participant management workflow

## What this workflow is

The event workspace lets an organization review event totals and registration trends, search and filter participants, inspect one registration, access an uploaded response file, and export attendee data.

## Purpose and roles

It supports event operations after publication and provides event owners with attendee records collected through the public registration flow. Organization access and event ownership are checked server-side. The administrator role is accepted for private file downloads, but the participant workspace and CSV export are organization-only.

## Features

- Overview totals, capacity remaining, category counts and a 30-day daily trend.
- Participant search across name, email, phone and registration code.
- Ticket and registration-date filtering; 50 records per page.
- QR pass dialog and individual registration detail view.
- Historical question labels from registration snapshots.
- Authorized attachment download and full CSV export.

## Entry points and dependencies

| Entry                                                                                                        | Responsibility                                       |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| `/dashboard/events/[eventId]/overview`                                                                       | Event metrics and chart                              |
| `/dashboard/events/[eventId]/participants`                                                                   | Search, filters, paging, QR dialog and export action |
| `/dashboard/events/[eventId]/participants/[registrationId]`                                                  | Registration detail and answers                      |
| `src/server/queries/event-management.ts`                                                                     | Stats, participant list and detail query functions   |
| `src/server/queries/events.ts`                                                                               | `getOwnedEvent` scope check                          |
| `src/components/dashboard/participant-filters.tsx`, `qr-ticket-dialog.tsx`, `export-participants-button.tsx` | Workspace controls                                   |
| `/api/events/[eventId]/participants/export`                                                                  | CSV Route Handler (`GET`)                            |
| `/api/events/[eventId]/participants/[registrationId]/files/[fieldKey]`                                       | Private file Route Handler (`GET`)                   |

## Execution sequence

```mermaid
flowchart TD
    A[Owner opens event overview or participants] --> B[Query resolves owned event from session scope]
    B --> C{Event belongs to current organization?}
    C -->|No| D[Return not found]
    C -->|Yes| E[Load stats or parse q, ticket, from, to, page]
    E --> F{Filters valid?}
    F -->|No| G[Use default filter state]
    F -->|Yes| H[Build scoped MongoDB query]
    G --> H
    H --> I[Render paginated rows, totals, QR and details links]
    I --> J{Owner action}
    J -->|Open detail| K[Load registration, snapshots, answers and QR]
    J -->|Export| L[GET CSV route rechecks ORG session and ownership]
    J -->|Download file| M[GET file route checks role, event, registration and field reference]
    L --> N[Return formula-escaped CSV attachment]
    M --> O[Stream authenticated Cloudinary file or return error]
```

## Data flow and endpoint details

The participant page parses query parameters `q`, `ticket`, `from`, `to`, and `page` using `participantFiltersSchema`. Dates are `dd-mm-yy` converted to day boundaries in IST. The query is always scoped to the owned event, escapes regular-expression metacharacters in search input, sorts newest first, and limits to 50 registrations per page. It searches name/email/phone/registration code and resolves ticket labels and QR data URLs.

The overview loads the event and aggregates registration counts by ticket and by day for the most recent 30 days. The event’s stored registration count is compared with actual registration documents when determining totals; sold count similarly accounts for persisted registrations.

| Route                                                                      | Request and authorization                                                                                                                                                        | Successful response                                                             | Errors                                                                         |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `GET /api/events/{eventId}/participants/export`                            | Auth.js session must contain an organization ID and role `ORG`; `eventId` must be a 24-character hex Mongo ID; event must belong to that organization                            | `text/csv; charset=utf-8`, attachment named `{slug}-participants.csv`, no-store | 401 unauthenticated, 403 wrong role, 400 invalid ID, 404 unowned/missing event |
| `GET /api/events/{eventId}/participants/{registrationId}/files/{fieldKey}` | Session role `ORG` or `ADMIN`; all identifiers/field key validated; organization event scoped to owner; registration must belong to event; answer must be a valid file reference | Private no-store attachment stream from authenticated Cloudinary delivery       | 401, 403, 400, 404, or 502 if upstream file unavailable                        |

CSV columns include Name, Email, Phone, Registration ID, Ticket Category, Registered At, and dynamic answer columns built from current form fields plus saved snapshots. File answers are represented as “Uploaded file” rather than exposing storage URLs. Values beginning with `=`, `+`, `-`, or `@` are prefixed with an apostrophe, quotes are doubled, and cells are quoted.

The detail query resolves answers using historical form snapshots first, then compatible current field data. The file URL is generated only for validated event-scoped private file references.

## Rules, edge cases and limitations

- Participant list, details, stats, and export are scoped to the authenticated organization’s event.
- Invalid query filters fall back to defaults; date ranges where `from` follows `to` fail schema validation.
- Pagination is fixed at 50 rows per page; the requested page is clamped to the available page count.
- An attendee’s QR encodes the registration code; it is a ticket display, not a check-in scanner workflow.
- Historical snapshots preserve field key/label/type/order for registrations after organizer form edits.
- CSV exports all matching event registrations, not only the current UI page/filter selection.
- CSV output omits attachment contents and replaces file answers with a marker.
- File downloads are attachment responses with no-store, nosniff, and no-referrer headers; unauthorized or mismatched references are not served.

## Important files

| File                                                                                    | Responsibility                        |
| --------------------------------------------------------------------------------------- | ------------------------------------- |
| `src/server/queries/event-management.ts`                                                | Event overview, list and detail reads |
| `src/app/(dashboard)/dashboard/events/[eventId]/participants/page.tsx`                  | List page and UI wiring               |
| `src/app/(dashboard)/dashboard/events/[eventId]/participants/[registrationId]/page.tsx` | Detail page                           |
| `src/app/api/events/[eventId]/participants/export/route.ts`                             | CSV construction and download         |
| `src/app/api/events/[eventId]/participants/[registrationId]/files/[fieldKey]/route.ts`  | Private file delivery                 |
| `src/server/services/registration-form-history.ts`                                      | Historical columns and fields         |
| `src/lib/validations/participants.ts`                                                   | Filter validation                     |

## Screenshots

<!-- Add screenshot here: screenshots/event-overview.png -->

<!-- Add screenshot here: screenshots/participant-list.png -->

<!-- Add screenshot here: screenshots/participant-details.png -->

<!-- Add screenshot here: screenshots/participant-export.png -->

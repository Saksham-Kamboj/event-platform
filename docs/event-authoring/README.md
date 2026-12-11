# Event authoring workflow

## What this workflow is

Event authoring is the organization’s dashboard workflow for creating an event and configuring its details, media, ticket categories, registration fields, and public landing page before publication.

## Purpose and problem solved

It turns event setup into editable dashboard sections and initializes related records together, so a new event has a usable ticket category, attendee identity fields, and landing-page document without separate manual setup.

## Features and roles

- Event name, description, category, date/time, mode, venue or meeting link, contact fields, capacity, and registration window.
- Banner, event logo, gallery images (up to eight), and promotional video URL (embedded on the public page when YouTube/Vimeo links can be converted, with an external watch link).
- Multiple free ticket categories; categories may be edited, archived/restored, or deleted subject to lifecycle rules.
- Dynamic registration fields: text, textarea, email, phone, number, select, radio, checkbox, date, and file.
- Classic/editorial landing templates, primary color, font, headline, subheading, hero image, seven section types, required section headings, and section visibility/order.

The organization owning the event authors it. The server resolves ownership from the authenticated organization session.

## Entry points and dependencies

| Entry                                                                                                                          | Responsibility                                               |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `/dashboard/events/new`, `src/components/forms/event-setup-flow.tsx`                                                           | Initialize event and enter setup                             |
| `/dashboard/events/[eventId]/details`, `/media`, `/tickets`, `/form`, `/builder`, `/review`                                    | Event authoring sections                                     |
| `src/app/(dashboard)/dashboard/events/[eventId]/layout.tsx`, `src/components/dashboard/event-setup-progress-provider.tsx`      | Load once and share setup progress across an event workspace |
| `src/components/forms/event-form.tsx`, `event-media-fields.tsx`, `ticket-category-editor.tsx`, `registration-form-builder.tsx` | Section interactions                                         |
| `src/components/landing/landing-page-builder.tsx`, `landing-page-appearance.tsx`                                               | Landing-page editor                                          |
| `src/server/actions/events.ts`, `ticket-categories.ts`, `registration-forms.ts`, `landing-pages.ts`                            | Mutations                                                    |
| `src/server/services/event-creation.ts`, `event-setup.ts`, `ticket-category-lifecycle.ts`                                      | Setup and category lifecycle rules                           |
| `src/server/queries/events.ts`, `ticket-categories.ts`, `registration-forms.ts`, `landing-pages.ts`                            | Data loading                                                 |
| `src/models/event.ts`, `ticket-category.ts`, `form-field.ts`, `landing-page.ts`                                                | MongoDB documents                                            |

## Execution sequence

```mermaid
flowchart TD
    A[Organization opens Events and chooses Create] --> B[createEvent validates details and ownership]
    B --> C{Valid and slug available?}
    C -->|No| D[Return validation or conflict error]
    C -->|Yes| E[createEventWithDefaults initializes Event, Ticket, FormFields and LandingPage]
    E --> F[Edit details and date, capacity, registration window]
    F --> G[Upload or set media]
    G --> H[Create or edit free ticket categories]
    H --> I[Configure registration fields and rules]
    I --> J[Arrange landing sections and theme; preview]
    J --> K[Save actions validate ownership and Zod schema]
    K --> L[Update MongoDB and revalidate dashboard/public paths]
    L --> M[Review configuration]
    M --> N[Continue to publishing workflow]
```

### Creation and persistence

`createEvent` in `src/server/actions/events.ts` first requires organization access and parses `eventSchema`. A readable slug comes from the event name via `slugify`; a collision causes up to five candidate attempts with numeric suffixes. `createEventWithDefaults` in `src/server/services/event-creation.ts` writes the event and its initial category, default required Full name/Email address/Phone number fields, and landing page. The setup service coordinates cleanup of partial records if initialization fails. Event date/time inputs are parsed as IST; optional registration datetimes are converted to explicit `+05:30` instants.

### Editing sections

Section pages load through the corresponding server queries and pass data to client components. Client editors validate required fields (`eventSchema`, `ticketCategoryInputSchema`, `registrationFieldsSchema`, `createLandingPageSaveSchema`) before invoking server actions and render inline errors beside missing or invalid fields. Server actions check session ownership and re-validate inputs before any write, returning `{ ok: false, error, fieldErrors? }` on failure so invalid submissions leave saved data and setup progress unchanged. Successful writes revalidate relevant dashboard sections and the public event path. Event and media fields are saved through `updateEvent`; uploaded images use `/api/upload` and the Cloudinary integration when configured. Setup saves advance the event's setup revision and invalidate reviews for earlier revisions. Event-field updates do this atomically with their data update; ticket, form, and landing-page actions track pending writes and advance the revision again when finished, so a review cannot complete in the middle of a multi-document save.

The step progress shown above event setup pages uses `Event.setupProgress` for Details, Media, Tickets, Registration form, Landing page, and Publish. A step is marked complete only after its corresponding save succeeds (or publish succeeds); opening a page and navigating do not complete it. The Review step is derived from publish readiness and whether the reviewed setup revision is current. The event-specific `[eventId]/layout.tsx` calls the organization-scoped `getOwnedEventSetupProgress` query once when the workspace opens; the query lazily initializes legacy events from their current readiness when they have no progress record. Its initial value is held by `EventSetupProgressProvider`, which stays mounted across navigation among that event's nested pages. Successful save, review, and publish actions update this client state directly, without a progress read during page navigation. Changing event IDs remounts the provider with that event's progress, and a full refresh reloads persisted status. Progress updates also revalidate event setup page paths. This status UI is confined to the page progress; sidebar navigation is unchanged and all pages remain accessible.

Ticket updates use `saveTicketCategory`. Quantity is a positive integer not below the category's sold count, and total active ticket capacity cannot exceed the event-wide `maxRegistrations` limit. Existing registrations prevent deletion; categories with sold seats should be archived. No event can delete or archive its final active ticket category, and restoring an archived category is blocked if it would exceed `maxRegistrations`. Ticket category mutations and `maxRegistrations` updates acquire `withEventCapacityLock` so concurrent saves cannot oversubscribe remaining event capacity. Registration fields are saved by `saveRegistrationForm`; the schema requires at least the three default identity fields, limits forms to 30 fields, requires unique keys, and validates field options and numeric/length rules. Landing settings and ordered sections are saved by `saveLandingPage`, which validates base structure with `landingPageSchema` and enforces organizer name, contact email/phone, and offline venue location plus map/directions URL via `createLandingPageSaveSchema(event.mode)`; public page caches are revalidated. Public venue sections embed the map iframe and link out to Maps; promotional videos embed when possible and still open externally.

## Data flow

| Data                                 | Validation/transformation                                                                                                                                                                                                                                        | Storage                          |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Event details                        | `eventSchema`: future event time, end after start, online meeting URL, registration window before event start, URL and capacity rules; `eventMediaSchema` additionally requires `maxRegistrations`, `registrationStart`, and `registrationEnd` when saving Media | `events` collection              |
| Media                                | URL validation; upload endpoint and Cloudinary configuration when uploading                                                                                                                                                                                      | Event URLs and Cloudinary assets |
| Ticket categories                    | `ticketCategoryInputSchema`, unique event/name index, lifecycle service                                                                                                                                                                                          | `ticketcategories`               |
| Registration fields                  | `registrationFieldsSchema`, unique keys, options and rule consistency                                                                                                                                                                                            | `formfields`                     |
| Landing-page appearance and sections | `landingPageSchema` (including required trimmed section headings), legacy blank-heading backfill in `getLandingPageData`, and `createLandingPageSaveSchema` (organizer contact and offline venue rules) with server ownership check                              | `landingpages`                   |

## Errors, conditions and limits

- Organization access and event ownership are rechecked by each server mutation.
- Event name must be 3–120 characters; description must contain at least 10 characters; event start must be in the future and end time after start.
- Event Media requires a positive whole-number `maxRegistrations` (not lower than existing registrations) and both `registrationStart` and `registrationEnd` date-time values in IST, with `registrationEnd` after `registrationStart` and before event start. Saving Details does not clear previously saved capacity or registration window values.
- An online event needs a meeting link. Registration start/end must precede the event, and start must precede end.
- Gallery images are limited to eight. Cloudinary-backed upload behavior requires configured credentials.
- A registration form must retain at least three fields and may contain at most 30. Choice fields need unique options; numeric limits apply only to number fields and length constraints only to text-like fields.
- Category deletion is blocked for categories with sales/registrations; removing or archiving the last active category is blocked across all event statuses, and total active ticket capacity cannot exceed `maxRegistrations`.
- Event-wide `maxRegistrations` cannot be lowered below existing registrations or total active ticket capacity.
- Changes made to an already published event can affect its public page and registration form; registration records preserve field snapshots for historical interpretation.

## Important files

| File                                                                                                                                         | Responsibility                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `src/components/forms/event-setup-flow.tsx`                                                                                                  | Setup navigation and persisted completion indicators      |
| `src/server/actions/events.ts`                                                                                                               | Create/update event fields                                |
| `src/server/services/event-creation.ts`                                                                                                      | Initialize event defaults and cleanup                     |
| `src/server/actions/ticket-categories.ts`, `src/server/services/ticket-category-lifecycle.ts`, `src/server/services/ticket-capacity-lock.ts` | Category mutations, lifecycle rules and capacity locking  |
| `src/server/actions/registration-forms.ts`                                                                                                   | Registration field persistence                            |
| `src/server/actions/landing-pages.ts`                                                                                                        | Landing page persistence                                  |
| `src/server/services/event-review.ts`                                                                                                        | Setup revision changes that invalidate pre-publish review |
| `src/server/queries/event-setup-progress.ts`                                                                                                 | Organization-scoped progress and legacy initialization    |
| `src/server/services/event-setup-progress-cache.ts`                                                                                          | Progress route revalidation                               |
| `src/app/(dashboard)/dashboard/events/[eventId]/layout.tsx`                                                                                  | Load progress at the event workspace boundary             |
| `src/components/dashboard/event-setup-progress-provider.tsx`                                                                                 | Shared client state and successful-action updates         |
| `src/lib/validations/event.ts`, `registration-form.ts`, `ticket-category.ts`, `landing-page.ts`, `errors.ts`                                 | Input schemas and field errors                            |
| `src/models/event.ts`, `ticket-category.ts`, `form-field.ts`, `landing-page.ts`                                                              | Persistent structures                                     |

## Screenshots

![Event created / media](../../tests/artifacts/screenshots/complete-demo/05-event-created.png)

![Event media](../../tests/artifacts/screenshots/complete-demo/06-event-media.png)

![Ticket categories](../../tests/artifacts/screenshots/complete-demo/07-tickets-configured.png)

![Registration form builder](../../tests/artifacts/screenshots/complete-demo/08-registration-form.png)

![Landing page builder](../../tests/artifacts/screenshots/complete-demo/09-landing-page.png)

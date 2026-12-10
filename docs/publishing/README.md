# Publishing and event lifecycle workflow

## What this workflow is

This workflow evaluates an event before publication and controls whether its public page accepts registrations or remains visible. It covers publish, unpublish, close, cancel, and eligible deletion.

## Purpose

It gives organizers explicit control over public availability while preserving registrations on closed, unpublished, or cancelled events. Publishing checks required setup before changing status.

## Features and roles

- Review page and readiness findings.
- Publish and unpublish controls.
- Close registrations while leaving event content visible.
- Cancel event and optionally notify registered participants by email.
- Delete only events meeting role-specific status and registration rules.
- Administrator event takedown for published/closed events.

Organization owners manage their own events. Platform admins can take down published/closed events and delete cancelled empty events.

## Entry points and relevant modules

| Entry | Responsibility |
| --- | --- |
| `/dashboard/events/[eventId]/review`, `src/components/forms/event-publishing-controls.tsx` | Readiness and review |
| `/dashboard/events/[eventId]/settings` | Lifecycle controls |
| `src/server/actions/events.ts` | `publishEvent`, `unpublishEvent`, `closeEventRegistrations`, `cancelEvent`, `deleteOrganizationEvent` |
| `src/server/services/event-publish-readiness.ts` | Readiness evaluation |
| `src/server/services/event-cancellation.ts` | Attendee cancellation notifications |
| `src/server/actions/admin.ts` | `takeDownEvent`, `deleteCancelledEvent` |
| `src/lib/event-status.ts` | Status behavior |

## Execution sequence

```mermaid
flowchart TD
    A[Owner opens Review or Settings] --> B[Load owned event and publish readiness]
    B --> C{Readiness complete?}
    C -->|No| D[Show missing requirements and link to editor]
    D --> A
    C -->|Yes| E[Owner requests publish]
    E --> F[Server validates role, ownership and current status]
    F --> G{Allowed transition?}
    G -->|No| H[Return action error]
    G -->|Yes| I[Set PUBLISHED and revalidate public/dashboard paths]
    I --> J[Public page becomes available]
    J --> K{Owner closes, unpublishes or cancels?}
    K -->|Close| L[Set CLOSED; show page without accepting registrations]
    K -->|Unpublish| M[Set DRAFT; public route unavailable]
    K -->|Cancel| N[Set CANCELLED; notify attendees when SMTP is configured]
    O[Admin requests takedown] --> P[Require ADMIN; transition PUBLISHED/CLOSED to CANCELLED]
    P --> N
    N --> Q{Eligible empty event deletion?}
    Q -->|No registrations and allowed status| R[Delete event and setup records]
    Q -->|Has registrations or status disallowed| S[Preserve event and registrations]
```

## Status behavior and data

`getOwnedEventPublishReadiness` evaluates the actual event, ticket, registration-form, and landing-page setup. A failed readiness result is returned to the UI for correction. `publishEvent` rechecks authorization and readiness server-side before changing the event status to `PUBLISHED`. Actions return success/error objects and revalidate the relevant dashboard and public event routes.

| Status | Public behavior | Registration behavior |
| --- | --- | --- |
| `DRAFT` | Event page is unavailable (404) | Not accepted |
| `PUBLISHED` | Full public event content | Accepted only when date/window/capacity allow |
| `CLOSED` | Full public event content | Not accepted |
| `CANCELLED` | Cancelled notice; landing content/form hidden | Not accepted |

Closing, unpublishing, and cancellation preserve registrations. Cancellation notification is attempted through Nodemailer when configured. An organization's delete action allows only its own draft/cancelled event with zero registrations. Admin deletion requires cancelled status and zero registrations. Event setup records (ticket categories, form fields, landing page) are cleaned up after successful event deletion.

## Validation, errors and edge cases

- Event IDs are validated; session role and ownership are rechecked on server actions.
- Publish readiness is enforced at the mutation boundary, not only by the review UI.
- Lifecycle updates require an allowed current status; stale or no-longer-available events return an error.
- Cancellation emails are conditional on SMTP. Existing registration records remain available to the organizer after cancellation.
- Deletion checks both registration documents and the event registration counter to reduce risk from inconsistent counts.
- If setup-record cleanup encounters an error after deletion, the event record is already removed and cleanup failure is logged.

## Important files

| File | Responsibility |
| --- | --- |
| `src/server/actions/events.ts` | Organization lifecycle actions |
| `src/server/services/event-publish-readiness.ts` | Publication criteria |
| `src/server/services/event-cancellation.ts`, `src/lib/email.ts` | Cancellation message delivery |
| `src/server/actions/admin.ts` | Admin takedown and deletion |
| `src/lib/event-status.ts` | Status transition helpers |
| `src/app/(dashboard)/dashboard/events/[eventId]/review/page.tsx` | Readiness/review route |
| `src/app/(dashboard)/dashboard/events/[eventId]/settings/page.tsx` | Event settings route |

## Screenshots

<!-- Add screenshot here: screenshots/publish-review.png -->

<!-- Add screenshot here: screenshots/event-settings.png -->

<!-- Add screenshot here: screenshots/cancelled-event.png -->

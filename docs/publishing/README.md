# Publishing and event lifecycle workflow

## What this workflow is

This workflow evaluates an event before publication, records an explicit review of the current setup, and controls whether its public page accepts registrations or remains visible. It covers publish, unpublish, close, cancel, and eligible deletion.

## Purpose

It gives organizers explicit control over public availability while preserving registrations on closed, unpublished, or cancelled events. Publishing checks required setup before changing status.

## Features and roles

- Review page, readiness findings, and an explicit mark-reviewed action.
- Publish and unpublish controls.
- Close registrations while leaving event content visible.
- Cancel event and optionally notify registered participants by email.
- Delete only events meeting role-specific status and registration rules.
- Administrator event takedown for published/closed events.

Organization owners manage their own events. Platform admins can take down published/closed events and delete cancelled empty events.

## Entry points and relevant modules

| Entry                                                                                                                                        | Responsibility                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `/dashboard/events/[eventId]/review`, `src/components/forms/event-review-controls.tsx`, `src/components/forms/event-publishing-controls.tsx` | Readiness, explicit review, and publishing controls                                                                              |
| `/dashboard/events/[eventId]/settings`                                                                                                       | Lifecycle controls                                                                                                               |
| `src/server/actions/events.ts`                                                                                                               | `markEventReviewComplete`, `publishEvent`, `unpublishEvent`, `closeEventRegistrations`, `cancelEvent`, `deleteOrganizationEvent` |
| `src/server/services/event-publish-readiness.ts`                                                                                             | Readiness evaluation                                                                                                             |
| `src/server/services/event-review.ts`                                                                                                        | Current-review comparison and setup-revision invalidation                                                                        |
| `src/server/services/event-cancellation.ts`                                                                                                  | Attendee cancellation notifications                                                                                              |
| `src/server/actions/admin.ts`                                                                                                                | `takeDownEvent`, `deleteCancelledEvent`                                                                                          |
| `src/lib/event-status.ts`                                                                                                                    | Status behavior                                                                                                                  |

## Execution sequence

```mermaid
flowchart TD
    A[Owner opens Review] --> B[Load owned event and publish readiness]
    B --> C{Readiness complete?}
    C -->|No| D[Show first missing requirement and link to editor]
    D --> A
    C -->|Yes| E[Owner marks review complete]
    E --> F[Server rechecks readiness and records current setup revision, reviewer and time]
    F --> G{Setup revision unchanged?}
    G -->|No| H[Ask owner to reload and review again]
    G -->|Yes| I[Review is current]
    I --> J[Owner requests publish]
    J --> K[Server validates authorization, readiness, review revision and current status]
    K --> L{Allowed transition?}
    L -->|No| M[Return action error]
    L -->|Yes| N[Set PUBLISHED and revalidate public/dashboard paths]
    N --> O[Public page becomes available]
    O --> P{Owner closes, unpublishes or cancels?}
    P -->|Close| Q[Set CLOSED; show page without accepting registrations]
    P -->|Unpublish| R[Set DRAFT; public route unavailable]
    P -->|Cancel| S[Set CANCELLED; notify attendees when SMTP is configured]
    T[Owner saves event, tickets, registration form or landing page] --> U[Advance setup revision and clear review]
    U --> V[Owner must review the updated setup before publishing]
    W[Admin requests takedown] --> X[Require ADMIN; transition PUBLISHED/CLOSED to CANCELLED]
    X --> S
    S --> Y{Eligible empty event deletion?}
    Y -->|No registrations and allowed status| Z[Delete event and setup records]
    Y -->|Has registrations or status disallowed| AA[Preserve event and registrations]
```

## Status behavior and data

`getOwnedEventPublishReadiness` evaluates the actual event, ticket, registration-form, and landing-page setup. A failed readiness result is returned to the UI for correction. `markEventReviewComplete` rechecks readiness and records `reviewedSetupRevision`, `reviewedBy`, and `reviewedAt` on the Event document only if the setup revision has not changed and no setup write is active. Saves to event details, ticket categories, registration fields, or landing-page content advance `setupRevision` and clear the prior review metadata. Multi-document setup writes track `setupChangesPending` and advance the revision again when finished, so review and publish cannot race an in-progress save. `publishEvent` checks readiness and requires the reviewed revision to equal the current setup revision, then repeats the revision and no-pending-write checks in its atomic status update. Existing events without review metadata require a fresh review before their next publish. The Review indicator in setup progress is derived from this current-review state and readiness; it is not a separate persisted flag. Successful publication sets the Publish progress flag to completed. Actions return success/error objects and revalidate the relevant dashboard and public event routes.

| Status      | Public behavior                               | Registration behavior                         |
| ----------- | --------------------------------------------- | --------------------------------------------- |
| `DRAFT`     | Event page is unavailable (404)               | Not accepted                                  |
| `PUBLISHED` | Full public event content                     | Accepted only when date/window/capacity allow |
| `CLOSED`    | Full public event content                     | Not accepted                                  |
| `CANCELLED` | Cancelled notice; landing content/form hidden | Not accepted                                  |

Closing, unpublishing, and cancellation preserve registrations. Cancellation notification is attempted through Nodemailer when configured. An organization's delete action allows only its own draft/cancelled event with zero registrations. Admin deletion requires cancelled status and zero registrations. Event setup records (ticket categories, form fields, landing page) are cleaned up after successful event deletion.

## Validation, errors and edge cases

- Event IDs are validated; session role and ownership are rechecked on server actions.
- Publish readiness is enforced at the mutation boundary, not only by the review UI.
- Opening the Review page does not complete review; an explicit action is required, and any later setup save invalidates the review.
- Publishing and reopening registrations require both current publish readiness and a current review; the server checks both at the mutation boundary.
- Lifecycle updates require an allowed current status; stale or no-longer-available events return an error.
- Cancellation emails are conditional on SMTP. Existing registration records remain available to the organizer after cancellation.
- Deletion checks both registration documents and the event registration counter to reduce risk from inconsistent counts.
- If setup-record cleanup encounters an error after deletion, the event record is already removed and cleanup failure is logged.

## Important files

| File                                                               | Responsibility                                |
| ------------------------------------------------------------------ | --------------------------------------------- |
| `src/server/actions/events.ts`                                     | Organization lifecycle actions                |
| `src/server/services/event-publish-readiness.ts`                   | Publication criteria                          |
| `src/server/services/event-review.ts`                              | Setup revision and current-review logic       |
| `src/server/services/event-cancellation.ts`, `src/lib/email.ts`    | Cancellation message delivery                 |
| `src/server/actions/admin.ts`                                      | Admin takedown and deletion                   |
| `src/lib/event-status.ts`                                          | Status transition helpers                     |
| `src/app/(dashboard)/dashboard/events/[eventId]/review/page.tsx`   | Readiness/review route                        |
| `src/components/forms/event-review-controls.tsx`                   | Review status and explicit completion control |
| `src/app/(dashboard)/dashboard/events/[eventId]/settings/page.tsx` | Event settings route                          |

## Screenshots

![Final review](../../tests/artifacts/screenshots/complete-demo/10-review-completed.png)

![Event published](../../tests/artifacts/screenshots/complete-demo/11-event-published.png)

![Event cancelled](../../tests/artifacts/screenshots/event-management/08-event-cancelled.png)

![Event deleted](../../tests/artifacts/screenshots/event-management/09-event-deleted.png)

![Admin event takedown](../../tests/artifacts/screenshots/complete-demo/22-event-taken-down.png)

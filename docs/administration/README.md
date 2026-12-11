# Platform administration workflow

## What this workflow is

The platform administrator dashboard shows cross-platform organization/event totals and supports organization activation changes, event takedown, and deletion of cancelled events with no registrations.

## Purpose and role

This bonus workflow provides platform-level access controls beyond the organization workspace. It is restricted to accounts with `ADMIN` role and enforced in the dashboard layout, authorization helpers, queries, and server actions.

## Features

- Platform totals, 30-day registration trend chart with accessible non-chart summary, event status breakdown, organization activity/onboarding metrics, and organization/event lists with pagination.
- Activate or deactivate an organization.
- Take a published or closed event down by setting it to cancelled.
- Delete a cancelled event only when it has no registration records or counter value.
- Notify attendees on takedown when email delivery is configured.

Administrator credentials are provisioned by the seed script, not through organization signup. Both roles use `/login`; `/admin/login` redirects there.

## Entry points and dependencies

| Entry                                                              | Responsibility                                                   |
| ------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `/dashboard/admin`, `src/app/(dashboard)/dashboard/admin/page.tsx` | Aggregate overview, 30-day trend chart, and status breakdowns    |
| `/dashboard/admin/organizations`                                   | Organization list and status controls                            |
| `/dashboard/admin/events`                                          | Cross-platform event list and takedown/delete controls           |
| `src/app/(dashboard)/dashboard/admin/layout.tsx`, `src/proxy.ts`   | Admin role gate                                                  |
| `src/server/queries/admin.ts`                                      | Platform totals and paginated reads                              |
| `src/server/actions/admin.ts`                                      | `setOrganizationStatus`, `takeDownEvent`, `deleteCancelledEvent` |
| `src/server/authz.ts`, `src/lib/rbac.ts`                           | Server role authorization                                        |
| `src/server/services/event-cancellation.ts`                        | Optional attendee notices                                        |

## Execution sequence

```mermaid
flowchart TD
    A[Administrator signs in at /login] --> B[Role stored in Auth.js session]
    B --> C[Open /dashboard/admin]
    C --> D{ADMIN role active?}
    D -->|No| E[Redirect or deny access]
    D -->|Yes| F[Load platform totals and paged records]
    F --> G{Choose action}
    G -->|Organization status| H[Validate org ID and boolean]
    H --> I[Require ADMIN; update ORG record]
    I --> J[Revalidate organization page]
    G -->|Takedown event| K[Validate event ID and current PUBLISHED/CLOSED status]
    K --> L[Set CANCELLED; notify attendees if SMTP configured]
    L --> M[Revalidate admin and public event pages]
    G -->|Delete cancelled event| N[Require CANCELLED and zero documents/counter]
    N --> O{No registrations?}
    O -->|No| P[Return error; preserve event]
    O -->|Yes| Q[Delete event then clean ticket/form/landing records]
    Q --> R[Revalidate admin, organization and public paths]
```

## Data flow and business rules

Admin pages read via `src/server/queries/admin.ts`. Mutations are Server Actions with structured `{ ok, data? }` or `{ ok: false, error }` results. Each action validates incoming identifiers and confirms admin access on the server.

`setOrganizationStatus` accepts an organization ID and boolean `isActive`, and targets only records whose role is `ORG`. A deactivated organization cannot authenticate; its current session is also checked against current account status when resolved.

`takeDownEvent` only matches events currently `PUBLISHED` or `CLOSED`, changes status to `CANCELLED`, invokes cancellation mail, and revalidates the admin and public event paths. Existing registrations remain preserved.

`deleteCancelledEvent` requires `CANCELLED`, checks both the registration collection count and event `registrationCount`, and performs a conditional delete only if the record remains cancelled and empty. After deleting the event it attempts cleanup of ticket categories, form fields, and landing page. Cleanup errors are logged; they do not restore the deleted event.

## Validation, errors and limitations

- Non-admin sessions are rejected by page/layout/mutation boundaries. Hiding controls in the UI is not the authorization mechanism.
- Organization status update returns not-found when the target is missing or is not an organization.
- Takedown fails when the event is no longer in `PUBLISHED` or `CLOSED` state.
- Admin deletion is limited to cancelled events with no registration documents and a zero/missing registration counter.
- Takedown preserves registrations; attendee mail is optional and depends on SMTP configuration.
- This module has no separate admin login URL or independent administrator authentication provider.

## Important files

| File                                                         | Responsibility             |
| ------------------------------------------------------------ | -------------------------- |
| `src/app/(dashboard)/dashboard/admin/page.tsx`               | Admin dashboard            |
| `src/app/(dashboard)/dashboard/admin/organizations/page.tsx` | Organization management    |
| `src/app/(dashboard)/dashboard/admin/events/page.tsx`        | Event management           |
| `src/server/queries/admin.ts`                                | Admin data reads           |
| `src/server/actions/admin.ts`                                | Admin mutations            |
| `src/server/authz.ts`, `src/lib/rbac.ts`, `src/proxy.ts`     | Authorization and routing  |
| `src/server/services/event-cancellation.ts`                  | Optional cancellation mail |

## Screenshots

![Admin overview](../../tests/artifacts/screenshots/complete-demo/17-admin-overview.png)

![Admin organizations](../../tests/artifacts/screenshots/complete-demo/18-admin-organizations.png)

![Organization deactivated](../../tests/artifacts/screenshots/complete-demo/19-organization-deactivated.png)

![Admin events](../../tests/artifacts/screenshots/complete-demo/21-admin-events.png)

![Event taken down](../../tests/artifacts/screenshots/complete-demo/22-event-taken-down.png)

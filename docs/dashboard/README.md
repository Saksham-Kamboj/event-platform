# Organization dashboard workflow

## What this workflow is

The organization dashboard is the signed-in organizer’s home screen. It summarizes their own event and registration activity and provides entry points to create events and continue managing existing ones.

## Purpose

It gives event owners a scoped operational overview: event totals, active/upcoming/past events, recent registrations, and quick navigation to event management. It also keeps organization data isolated from other organizations.

## Features and role

- Organization dashboard totals and event lists.
- Upcoming/past event grouping and recent registration activity.
- Create-event shortcut and navigation to owned events.
- Separate administrator home route with platform-level totals (see [Platform administration](../administration/README.md)).

The organization dashboard requires an active `ORG` session. An `ADMIN` is routed to the admin dashboard.

## Entry points and dependencies

| Entry                                                                                | Responsibility                           |
| ------------------------------------------------------------------------------------ | ---------------------------------------- |
| `/dashboard`, `src/app/(dashboard)/dashboard/page.tsx`                               | Organization dashboard page              |
| `src/app/(dashboard)/dashboard/layout.tsx`                                           | Authenticated dashboard layout           |
| `src/components/dashboard/dashboard-chrome-skeleton.tsx`                             | Sidebar/header chrome while shell loads  |
| `src/components/dashboard/dashboard-event-list.tsx`, `recent-registrations-card.tsx` | Event and registration summaries         |
| `src/server/queries/dashboard.ts`                                                    | Organization-scoped dashboard read model |
| `src/server/authz.ts`, `src/server/authorization-scope.ts`, `src/lib/rbac.ts`        | Session identity and role checks         |
| `src/lib/routes.ts`                                                                  | Dashboard navigation paths               |

## Execution sequence

```mermaid
flowchart TD
    A[User opens /dashboard] --> B[proxy and dashboard layout read Auth.js session]
    B --> C{Active role and account ID?}
    C -->|No| D[Redirect to login or role home]
    C -->|ADMIN| E[Route to platform admin dashboard]
    C -->|ORG| F[Load dashboard query using session organization ID]
    F --> G[Aggregate event totals and registration activity]
    G --> H[Render counts, upcoming/past events and recent registrations]
    H --> I{Organizer action}
    I -->|Create event| J[Open /dashboard/events/new]
    I -->|Manage event| K[Open owned event workspace]
```

## Data and behavior

The dashboard query derives the organization scope from the authenticated session through the server access helpers; it does not accept an organization ID from the browser as the source of authorization. It loads the organization’s events and relevant registration summaries from MongoDB and returns display-ready data to the server-rendered dashboard page.

The create shortcut links into the event-authoring flow. Existing event links open the event workspace, where overview, participants, authoring and settings are handled by their respective workflow documents.

## Errors and limitations

- A missing, inactive, or invalid session cannot read the organization dashboard.
- Dashboard event and registration data is scoped to the session organization.
- Loading, error and empty-state handling are implemented in dashboard route components; exact figures reflect persisted records and aggregation logic.
- Navigating from the public site into `/dashboard` shows a full dashboard chrome skeleton (sidebar + header + content placeholders) while the authenticated shell resolves, instead of a content-only or blank flash.
- Event workspace routes under `/dashboard/events/[eventId]` show a step-bar + section skeleton while setup progress loads, then page-level skeletons for overview and other sections.
- No separate dashboard API endpoint exists; this is a server-rendered page backed by server queries.

## Important files

| File                                                     | Responsibility               |
| -------------------------------------------------------- | ---------------------------- |
| `src/app/(dashboard)/dashboard/page.tsx`                 | Dashboard route              |
| `src/server/queries/dashboard.ts`                        | Dashboard data access        |
| `src/app/(dashboard)/dashboard/layout.tsx`               | Role-aware workspace layout  |
| `src/components/dashboard/dashboard-chrome-skeleton.tsx` | Dashboard shell loading UI   |
| `src/components/dashboard/event-workspace-loading.tsx`   | Event workspace loading UI   |
| `src/components/dashboard/dashboard-event-list.tsx`      | Event list presentation      |
| `src/components/dashboard/recent-registrations-card.tsx` | Recent activity presentation |
| `src/lib/routes.ts`, `src/lib/rbac.ts`                   | Navigation and role routing  |

## Screenshots

![Organization dashboard](../../tests/artifacts/screenshots/complete-demo/03-org-dashboard.png)

![Events list](../../tests/artifacts/screenshots/complete-demo/04-events-list.png)

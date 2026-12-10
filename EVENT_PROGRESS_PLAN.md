# Event Setup Progress Plan

## Goal

Show a checkmark on an event setup step only after that step has been saved successfully. Keep the existing page layout, active-step styling, and unrestricted navigation unchanged.

## Scope

- Update progress indicators only.
- Keep every step and sidebar navigation link accessible at any time.
- Do not add pending/error indicators, draft persistence, discard controls, or navigation locks.
- Keep the sidebar visuals unchanged.

## How completion will work

- **Details:** mark complete after event creation succeeds or Details saves successfully.
- **Media:** mark complete after Media saves successfully.
- **Tickets:** mark complete after a ticket category is successfully added, saved, archived, restored, or deleted.
- **Registration form:** mark complete after the registration form saves successfully.
- **Landing page:** mark complete after the landing page saves successfully.
- **Review:** derive completion from the existing publish-readiness checks.
- **Publish:** derive completion from the event's persisted publication status.

The currently open step remains highlighted independently of its saved status. A step without a saved completion status keeps its existing number; a completed step shows the checkmark.

## Database change

Add an optional `setupProgress` field to the existing Event document with saved flags for Details, Media, Tickets, Registration form, and Landing page. Successful server save actions update the matching flag. Review and Publish continue to use readiness and event status, so they do not need save flags.

This uses the existing event collection; it does not add a collection. New events start with the appropriate initial flags, including Details complete after successful creation. Default ticket, form, and landing-page records created with the event will not by themselves count as user-saved steps.

### Existing events

Existing event documents will not have `setupProgress`. Until a step is explicitly saved after this change, its initial indicator will be derived from the currently persisted data and existing readiness rules. No destructive migration is planned. This cannot reconstruct whether an organizer explicitly clicked Save in the past, because the application has not stored that history.

## Implementation sequence

1. Add the optional progress field to the Event model and initialize it for newly created events.
2. Update the successful save actions to persist the corresponding step flag.
3. Add an organization-scoped server action that returns saved progress for an event.
4. Update the event progress component to load saved progress and show checks from that data, not from step order.
5. Refresh the progress display after successful saves. Leave navigation links and sidebar behavior unchanged.
6. Run lint and TypeScript checks; report any existing unrelated errors separately.

## Acceptance criteria

- Navigating to a later step never marks earlier steps complete by itself.
- A successful save marks only the corresponding step complete, and the check remains after refresh.
- Failed saves do not newly mark a step complete.
- Existing saved completion remains visible while the organizer visits other steps.
- All step links and sidebar navigation continue to work without locks.

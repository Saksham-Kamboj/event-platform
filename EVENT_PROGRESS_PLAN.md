# Implementation Plans

Status values: **Pending**, **In progress**, or **Complete**. Plans that have only been documented and not implemented are marked **Pending**.

## Instructions for All Plans

- After completing any task, return **only** the Git commit message in your final response—do not include any explanation, summary, or extra text.
- Before coding any implementation plan, read `README.md`, the relevant `docs/` pages, and applicable local instructions; inspect the current code path the change will affect.
- After implementing a plan, update the relevant documentation to reflect the actual resulting code structure and flow. Do not leave docs describing the old behavior.
- After code changes, run `pnpm format` and `pnpm lint`. Resolve issues and rerun as needed until both commands finish successfully with no errors.
- Prepare a concise Git commit message only after implementation, documentation updates, and both required commands are complete and clean. This instruction requires preparing the message; it does not by itself authorize creating a commit.

The current code structure and important application flows must be documented in `README.md` and relevant pages under `docs/`. Record verified facts about route areas, server/client boundaries, data models, and key request/action flows; do not document assumptions as facts.

## Plan 01 — Project-Wide Database Read Caching

**Status:** Complete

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

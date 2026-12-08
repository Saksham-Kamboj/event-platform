Read README.md before changing the project. Keep the code small and readable. Prefer Server Components; add client components only for state and browser interaction. Validate every server input with Zod. Derive organization ownership only from the Auth.js session, never from client-supplied organization IDs. Every dashboard query must scope records by organizationId. Keep mutations in src/server/actions, reads in src/server/queries, and Mongoose models in src/models. Do not commit secrets. After each feature run `npm run lint` and `npm run typecheck`.

## Required project references

For every implementation or review task, treat these files as the single reference set:

1. [PLAN.md](./PLAN.md) - architecture, build order, UI rules, security rules and definition of done.
2. [tracker.md](./tracker.md) - current completed, partial and pending feature status. Do not mark an item completed unless the code fully implements and validates it.
3. [Event Platform Hiring Assignment.pdf](./Event%20Platform%20Hiring%20Assignment.pdf) - original functional requirements, deliverables and evaluation criteria.
4. [README.md](./README.md) - setup, assumptions and existing project documentation.

Before starting a task:

- Read the relevant sections of `PLAN.md`.
- Check the matching status in `tracker.md`.
- Verify requirements against the assignment PDF.
- Use Tailwind CSS v4 and shadcn/ui for every new UI screen or component.
- Update `tracker.md` status only when implementation is complete.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

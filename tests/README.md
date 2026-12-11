# Gatherly Playwright E2E Suite

Everything for Playwright E2E testing lives inside `tests/` (configured by `playwright.config.ts` at the project root) and loads your existing `.env.local` via `@next/env`.

## Structure

- `tests/e2e/complete-demo.spec.ts` — Single continuous 1x-speed E2E journey (`tests/artifacts/videos/complete-demo.webm`) from `/` -> Login as ORG -> Org Dashboard -> Events List -> Create Event -> Media & Window -> Tickets -> Registration Form -> Landing Page Builder -> Final Review -> Publish -> Public Event Page -> Participant Registration -> Participant Verification -> Org Profile view/update -> Logout -> Login as ADMIN -> Admin Overview -> Organizations (deactivate/reactivate) -> Admin Events -> Event takedown.
- `tests/modules/events.spec.ts` — Create/publish then cancel and delete when there are no registrations (`08-event-cancelled.png`, `09-event-deleted.png`).
- `tests/modules/admin.spec.ts` — Full admin module: publish an org event, then cover overview, admin profile view/update, organizations access toggle, event takedown, cancelled-event delete, and sidebar navigation (`01-org-event-published.png` … `13-admin-events-sidebar.png`).
- `tests/modules/organization.spec.ts` / `authentication.spec.ts` — Cover profile view and profile update (with restore for the seeded demo org).
- `tests/modules/` — Optional module-level specs (video recording disabled so only one final `complete-demo.webm` video is produced).
- `tests/support/` — `@next/env` loader (`env.ts`), Page Object Models (`pages/`), single-context video/screenshot fixture (`fixtures.ts`), screenshot helper (`screenshots.ts`), video saver (`video.ts`), test data builder (`test-data.ts`), local MongoDB cleanup (`helpers.ts`), build+start orchestrator (`run-playwright.mjs`), and summary reporter (`summary-reporter.ts`).
- `tests/artifacts/` — Generated outputs:
  - `tests/artifacts/videos/complete-demo.webm`
  - `tests/artifacts/screenshots/complete-demo/01-homepage.png` … `22-event-taken-down.png`
  - `tests/artifacts/screenshots/admin-dashboard/01-org-event-published.png` … `13-admin-events-sidebar.png`
  - `tests/artifacts/reports/html/index.html`
  - `tests/artifacts/reports/results.json`
  - `tests/artifacts/reports/summary.json`

Screenshot and video attachments in the Playwright HTML report use the same relative paths as the files under `tests/artifacts/`.

## Commands

Ensure `.env.local` is configured (and seeded with `pnpm seed` if needed), then run:

```bash
# Build production app (pnpm build), start pnpm start, and run the complete E2E demo
pnpm test:e2e:demo

# Run with visible Chromium browser
pnpm test:e2e:headed

# Open the HTML test report
pnpm test:e2e:report

# Build and start independently
pnpm build
pnpm start
```

## Troubleshooting

- **Port 3000 in use:** Stop any running `pnpm dev` or `pnpm start` process before running `pnpm test:e2e:demo` so Playwright starts a fresh production server.
- **Missing credentials:** Ensure `MONGODB_URI`, `AUTH_SECRET`, `DEMO_ORG_EMAIL`, `DEMO_ORG_PASSWORD`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` are set in `.env.local`.
- **Windows Turbopack sandbox permission (`os error 5`):** Run `pnpm test:e2e:demo` from your normal local PowerShell terminal (not inside a restricted filesystem sandbox) so `next build` can create `.next` symlinks/junction points cleanly.

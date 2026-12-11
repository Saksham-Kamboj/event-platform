# Gatherly Playwright E2E Suite

Everything for Playwright E2E testing lives inside `tests/` (configured by `playwright.config.ts` at the project root) and loads your existing `.env.local` via `@next/env`.

## `artifacts/` vs `test-results/`

These are **not** duplicates for the same purpose:

| Folder                         | Purpose                                                                  | Git                   |
| ------------------------------ | ------------------------------------------------------------------------ | --------------------- |
| `tests/artifacts/screenshots/` | Named step screenshots used by README/docs (`01-homepage.png`, …)        | **Committed**         |
| `tests/artifacts/videos/`      | Curated demo video (`complete-demo.webm`) for README                     | **Committed**         |
| `tests/artifacts/reports/`     | HTML/JSON Playwright reports                                             | Ignored (regenerated) |
| `tests/test-results/`          | Playwright temporary run output (raw videos, traces, hashed attachments) | Ignored               |

Playwright first writes ephemeral media under `tests/test-results/`. The suite then copies the curated video into `tests/artifacts/videos/` and saves named screenshots into `tests/artifacts/screenshots/` for documentation.

## Structure

- `tests/e2e/complete-demo.spec.ts` — Single continuous 1x-speed E2E journey (`tests/artifacts/videos/complete-demo.webm`) from `/` -> Login as ORG -> Org Dashboard -> Events List -> Create Event -> Media & Window -> Tickets -> Registration Form -> Landing Page Builder -> Final Review -> Publish -> Public Event Page -> Participant Registration -> Participant Verification -> Org Profile view/update -> Logout -> Login as ADMIN -> Admin Overview -> Organizations (deactivate/reactivate) -> Admin Events -> Event takedown.
- `tests/modules/events.spec.ts` — Create/publish then cancel and delete when there are no registrations.
- `tests/modules/admin.spec.ts` — Full admin module coverage.
- `tests/modules/organization.spec.ts` / `authentication.spec.ts` — Profile view and update.
- `tests/modules/` — Optional module-level specs (video recording disabled so only one final `complete-demo.webm` video is produced).
- `tests/support/` — env loader, page objects, fixtures, screenshot/video helpers, test data, cleanup, run orchestrator, summary reporter.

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

After a successful demo run, commit refreshed docs media:

```bash
git add tests/artifacts/screenshots tests/artifacts/videos
```

## Troubleshooting

- **Port 3000 in use:** Stop any running `pnpm dev` or `pnpm start` process before running `pnpm test:e2e:demo` so Playwright starts a fresh production server.
- **Missing credentials:** Ensure `MONGODB_URI`, `AUTH_SECRET`, `DEMO_ORG_EMAIL`, `DEMO_ORG_PASSWORD`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` are set in `.env.local`.
- **Windows Turbopack sandbox permission (`os error 5`):** Run `pnpm test:e2e:demo` from your normal local PowerShell terminal (not inside a restricted filesystem sandbox) so `next build` can create `.next` symlinks/junction points cleanly.
- **README images broken on GitHub:** Screenshots/video must be committed under `tests/artifacts/screenshots` and `tests/artifacts/videos` (they used to be fully gitignored).

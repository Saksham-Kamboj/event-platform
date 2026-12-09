# Event Platform: Build Plan

Deadline: Wed 9 Dec 2026 (assumed 11:59 PM IST, same as the mail). Today is the deadline day, so the plan below is a single-day sprint.
Goal: a small, polished, working core (Modules 1-9) beats a big half-done app.

---

## 1. Final stack

| Area           | Choice                                                                    | Why (use this in README)                                                                            |
| -------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Framework      | Next.js 16 (latest stable, App Router, Turbopack) + TypeScript (strict)   | Full-stack in one repo, server components, easy Vercel deploy. Needs Node 20.9+                     |
| Database       | MongoDB (Atlas free tier)                                                 | Dynamic form answers and page sections are naturally documents; no migrations needed; fast to build |
| ODM            | Mongoose                                                                  | Typed schemas, validation, indexes, unique constraints, widely known                                |
| Auth           | Auth.js v5 (Credentials) + bcryptjs                                       | Session cookies, no custom JWT bugs                                                                 |
| Validation     | Zod (shared client + server)                                              | One schema, both sides                                                                              |
| Forms          | react-hook-form + @hookform/resolvers                                     | Standard, light                                                                                     |
| UI             | Tailwind CSS v4 + shadcn/ui + lucide-react                                | Fast, clean, accessible                                                                             |
| Server state   | Server Actions for mutations, route handlers for CSV / standalone uploads | Registration attachments stay in the registration mutation to validate and save them together       |
| Email          | Nodemailer + SMTP provider                                                | Provider-neutral SMTP transport; use a sandbox SMTP account for development                         |
| Files          | Cloudinary (or UploadThing)                                               | Works on Vercel (local disk does not)                                                               |
| QR (bonus)     | `qrcode`                                                                  | Tiny                                                                                                |
| Charts (bonus) | Recharts via shadcn chart                                                 | Already styled                                                                                      |
| Reorder        | up/down buttons first, `@dnd-kit` only if time remains                    |                                                                                                     |
| Deploy         | Vercel + MongoDB Atlas                                                    | Free                                                                                                |

Do not add: Redux, tRPC, GraphQL, microservices, Docker, i18n. Extra tech reads as over-engineering.

## 2. Theme and UI

- **Mandatory UI stack:** every screen and every reusable UI element must use Tailwind CSS v4 utilities and shadcn/ui components.
- Build forms with shadcn `Button`, `Input`, `Textarea`, `Label`, `Select`, `Checkbox`, `RadioGroup`, `Table`, `Card`, `Badge`, `Alert`, and other appropriate primitives instead of plain HTML controls or custom reusable variants.
- Shared data tables show row actions in a three-dot dropdown; keep Copy row ID first and let each page provide its own remaining menu items.
- Reuse the shared organization identity component anywhere an organization's logo, name and email are displayed.
- Use Tailwind classes for layout, spacing, typography, colors, responsive behavior and states.
- Do not add plain CSS component rules or one-off style objects for UI. Keep custom CSS in `globals.css` only for global theme variables and framework-level Tailwind setup; do not use it to recreate buttons, inputs, cards or page components.
- Do not use inline `style` except for a true dynamic value that cannot be expressed by Tailwind/theme tokens.
- Use shadcn theme tokens such as `bg-primary`, `text-primary-foreground`, `bg-card`, `text-muted-foreground` and `border-border`.
- Keep reusable colors, surfaces, borders, shadows, radii and interaction states in shared shadcn component variants. Pages should choose variants and use `className` mainly for layout and composition.
- Use a compact shared spacing rhythm across pages: field gaps `2`, card spacing `3`, and page/section gaps `4`; use larger spacing only for intentional hero or public-page emphasis.
- Existing `.btn`, `.field`, `.label`, `.surface` and other plain CSS UI helpers must not be used in new work and should be replaced with shadcn components plus Tailwind as files are updated.
- Base: shadcn `neutral` or `slate`, subtle radius `0.25rem` (4px) for all component corners. Keep fully round shapes only for elements whose circular shape is meaningful, such as avatars and status dots.
- Primary: indigo/violet (trustworthy, modern, not the default black).
- Font: Geist or Inter through `next/font`.
- Light mode first; dark mode only if time remains.

Suggested tokens (put in `globals.css`, adjust once visually):

```
--primary: oklch(0.511 0.262 276.966);   /* indigo-600 */
--primary-foreground: oklch(0.985 0 0);
--background: oklch(0.985 0.002 247);
--muted: oklch(0.968 0.007 247);
--border: oklch(0.929 0.013 255);
--ring: oklch(0.585 0.233 277);
```

Public landing page theme presets (the org picks one, plus optional custom color):
Indigo, Emerald, Rose, Amber, Slate. Fonts: Inter, Poppins, Playfair Display, JetBrains Mono (via CSS variables).

UI rules:

- Dashboard: sidebar on desktop, sheet on mobile.
- Dashboard header shows a route-aware breadcrumb below its title; organization event routes include the selected event name.
- Every list has a skeleton loader and an empty state with a CTA.
- Every form shows field-level errors plus a toast on success or failure.
- Event creation is a stepper: Details -> Media -> Tickets -> Form -> Landing page -> Publish.

## 3. Data model (Mongoose collections)

```
organizations   _id, name, email(unique), phone, passwordHash, logoUrl?, description?,
                role (ORG | ADMIN), isActive, createdAt

events          _id, organizationId(ref, indexed), name, slug(unique), description, category,
                date, startTime, endTime, mode (ONLINE | OFFLINE), venue?, meetingLink?,
                organizerName, contactEmail, contactPhone, bannerUrl?, logoUrl?,
                status (DRAFT | PUBLISHED | CLOSED | CANCELLED),
                maxRegistrations?, registrationCount (default 0),
                registrationStart?, registrationEnd?, createdAt

landingpages    _id, eventId(unique), template, theme { primary, font },
                headline?, subheading?,
                sections [ { id, type, visible, data } ]   // ordered array
                // type: about | schedule | speakers | sponsors | venue | faq | contact

formfields      _id, eventId(indexed), key, label, type, required, options[]?,
                validation { min, max, minLength, maxLength }?, order

ticketcategories _id, eventId(indexed), name, description?, quantity,
                 soldCount (default 0), order

registrations   _id, eventId, ticketCategoryId, registrationCode(unique, e.g. TF27-8K3Q9),
                name, email, phone, answers (Mixed: key -> value), createdAt
                // unique index { eventId, email } to stop duplicates
```

Notes to write in README:

- MongoDB chosen because registration answers differ per event (dynamic form) and landing page sections are an ordered list. Both fit documents better than many tables.
- Related data is kept in separate collections (not embedded) for events, tickets, fields and registrations, because registrations grow large and are queried, filtered and exported on their own.
- Sections are one ordered array inside `landingpages`: reorder is a single update.
- name, email and phone stay as real fields so search and filter are indexed; the rest of the answers sit in `answers`.
- Indexes: `events.slug`, `events.organizationId`, `registrations { eventId, createdAt }`, `registrations { eventId, email }` (unique), text or regex search on name/email/phone.
- Seat limit without transactions: atomic conditional update.
  ```ts
  const ticket = await TicketCategory.findOneAndUpdate(
    { _id: ticketId, eventId, $expr: { $lt: ["$soldCount", "$quantity"] } },
    { $inc: { soldCount: 1 } },
  );
  ```
  Same idea for the event-wide limit. If the registration insert fails afterwards (for example duplicate email), decrement the counters back. This is safe even on a single-node database.

## 4. Folder structure

```
src/
  app/
    (auth)/login, register
    (dashboard)/dashboard
      events/new
      events/[eventId]/(overview|participants|builder|form|tickets|settings)
    (admin)/admin            # bonus
    event/[slug]/            # public page
    event/[slug]/success/[code]
    api/events/[eventId]/participants/export/route.ts   # CSV
    api/upload/route.ts
  components/
    ui/                      # shadcn only
    dashboard/ builder/ public-event/ forms/
  lib/
    db.ts (cached mongoose connection)  auth.ts  email.ts  upload.ts  slug.ts  env.ts  utils.ts
    validations/   (zod: auth, event, ticket, form-field, registration)
  server/
    queries/       # read functions, always take the org id
    actions/       # thin server actions: events, tickets, form, registrations
    services/      # small business-logic helpers used by actions (one file per feature)
  models/          # mongoose: organization, event, landing-page, form-field, ticket-category, registration
  types/
proxy.ts           # route protection (Next 16 name for middleware)
scripts/seed.ts
```

Access control rule: every query and action for dashboard data takes `organizationId` from the session (never from the client) and filters by it. Write one helper `requireOrg()` and one `getOwnedEvent(eventId, orgId)` and reuse them everywhere.

## 5. Build order (one-day sprint, work in this order)

Target: submit by 9 PM so the last hours are buffer for deploy problems. Aim for the core only; skip every bonus.

**Block 1 (about 2 h): foundation**

1. `pnpm create next-app@latest` (TS, Tailwind, App Router, ESLint, `src/`), shadcn init, Mongoose + Atlas, `lib/env.ts`, `.env.example`.
2. Auth: register (organization logo uploads to Cloudinary), login, logout, route protection (`proxy.ts` + server check).
3. Dashboard layout + stats cards + upcoming/past + recent registrations.

**Block 2 (about 3 h): event, tickets, form** 4. Event create/edit (basic details, banner, logo), slug generation. Use one long form first; the stepper is polish. 5. Ticket categories + limits + registration dates. 6. Form builder: add/remove fields, types, options, required. Reorder with up/down buttons.

**Block 3 (about 3 h): the heart of the project** 7. Landing page builder: one template, section add/remove/up-down reorder, theme preset + font, preview. 8. Public page `/event/[slug]`: renders sections, remaining seats, dynamic form from `FormField`, Zod schema built at runtime from the field list (same function on client and server). 9. Registration action (atomic seat counters, code generation, closed/sold-out checks) + success page + email.

**Block 4 (about 2 h): management and shipping** 10. Participants table: search, ticket filter, detail view, CSV export. Per-event stats. 11. Event actions: publish/unpublish/close/cancel/delete. 12. Deploy to Vercel first, then fix env/Atlas issues. Seed one demo org + one published event. 13. README (use section 7), then the 3-5 min demo video. Submit the form.

What to cut if you run late (in this order): stepper UI, date-range filter, delete event (keep cancel), logo upload on sign-up (accept URL), email (log to console and say so in README). Never cut: server-side ownership checks, server validation, seat limit, CSV export, README.

Bonus: only if everything above is done and deployed, do the QR ticket. Nothing else.

## 6. Git plan

- Commit after every small working piece (15-30 commits total). Conventional-ish messages:
  `feat: add organization registration`, `fix: block registration after end date`, `refactor: extract getOwnedEvent`.
- Branch not required, but `main` should always run.
- Never fake or squash history. Reviewers read it.

## 7. README checklist

Overview, stack and reasons, setup steps, `.env.example`, ER diagram (use dbdiagram.io or Mermaid), test credentials, completed / skipped / known issues, assumptions (for example: one organizer per org, times in IST, duplicate email blocked per event, cancel = status change, not delete).

## 8. Security checklist (10 marks)

- bcrypt hash, min password rules, no password in logs or responses.
- Ownership check on every dashboard query and action.
- Account profile reads and updates use only the signed-in account ID and role from the Auth.js session; profile updates are validated with Zod.
- Organization owners may hard-delete their draft or cancelled events only when they have zero registrations. Admins may hard-delete cancelled events only when they have zero registrations. Events with registrations use cancellation/takedown and retain their records.
- Zod validation on server for all inputs, including the dynamic registration form.
- Upload: type and size limit.
- CSV export: escape values starting with `= + - @`.
- Public pages return PUBLISHED and CLOSED events; hide draft/cancelled. CLOSED events remain viewable but do not accept registrations.
- Secrets only in `.env`; `.env.example` has placeholders.
- Apply shared server-side rate limits to login, organization signup, event registration and image upload; document the limits and storage strategy.

---

# AGENTS.md (paste this into the repo root; give it to any AI agent)

You are helping build a production-quality event management platform with Next.js 16 (App Router), TypeScript strict, Tailwind v4, shadcn/ui, MongoDB + Mongoose, Auth.js, Zod and react-hook-form. Read PLAN.md before changing anything. The code must read like a careful junior-to-mid developer wrote it by hand.

## Style: write human code

- Small, focused files and functions. One job each. Descriptive but short names (`getOwnedEvent`, not `fetchEventDataByIdAndValidateOwnership`).
- Comments only for non-obvious "why". Never narrate what the code does. No section banners, no `// Step 1`, no JSDoc on obvious functions, no emojis in code, comments or commits.
- No dead code, no commented-out code, no unused imports, no placeholder TODOs left behind.
- Do not wrap everything in try/catch. Handle errors where something can actually fail (DB unique violation, email send, upload) and return a clear message.
- Do not create abstractions until something is used at least twice. No generic "utils" dumping ground, no factories, no manager classes.
- Keep consistent patterns: same file layout for every feature, same action return shape `{ ok: true, data } | { ok: false, error }`.
- User-facing text: plain, short, specific ("Registration closed on 12 Dec", not "An error has occurred").
- Prefer server components; add `"use client"` only where state or events are needed.
- Use shadcn components as they are. Do not restyle them with long one-off class lists; use theme tokens (`bg-primary`, `text-muted-foreground`), not hard-coded hex.
- Keep reusable colors, surfaces, borders, shadows, radii and interaction states in shared shadcn component variants. Pages should choose variants and use `className` mainly for layout and composition.
- UI implementation rule: Tailwind CSS and shadcn/ui are mandatory on every screen. Plain CSS, ad-hoc HTML control styling and custom CSS helper classes are prohibited for new UI work.

## Architecture rules

- Types: no `any`, no `as` casts to silence errors, no `@ts-ignore`. Infer types from Zod (`z.infer`) and Mongoose (`InferSchemaType`).
- Validation: every input is validated with a Zod schema from `lib/validations/*` on the server. Client reuses the same schema.
- Access control: org id comes from the session only. Every dashboard query/action filters by `organizationId`. Use `requireOrg()` and `getOwnedEvent()`.
- Mutations are server actions in `server/actions`; reads are functions in `server/queries`. Components do not touch Mongoose models directly.
- Registration must recheck status and dates, then reserve seats with atomic conditional `findOneAndUpdate` + `$inc` (per-category and event-wide), and roll the counters back if saving fails. Never use read-then-write for seat counts.
- Mongoose: connect through one cached helper in `lib/db.ts` (avoid new connections on every hot reload), use `.lean()` for read-only queries, and never send raw documents to client components (convert `_id` to string, strip `passwordHash`).
- Env vars are read through one validated `lib/env.ts` (Zod). Never hard-code secrets or commit `.env`.
- Every page that loads data has a loading state, empty state and error state.
- Mobile first, test at 375px, 768px and 1280px.
- Accessibility basics: labels on inputs, button text or aria-label, visible focus.

## Component standards (frontend)

- Pages, layouts and data-reading components are Server Components. Never put `"use client"` on a `page.tsx` or `layout.tsx`.
- Anything that needs state, effects, event handlers, browser APIs or react-hook-form goes into its own small client component file, and the server component imports it as a leaf. Example: `page.tsx` (server, fetches data) -> `<RegisterForm fields={fields} />` (client, in `register-form.tsx`).
- Keep the client boundary as low as possible. If only a button needs `onClick`, make only that button a client component, not the whole card or section.
- Pass only serializable props to client components (plain objects, strings, numbers; no Mongoose documents, no functions except server actions).
- Do not fetch initial data in `useEffect`. Fetch on the server and pass it down. Client-side fetching is only for things that change after load and cannot be URL-driven.
- One component per file, one job per component. If a component passes about 100 lines or mixes data fetching, layout and interaction, split it.
- Naming: files in kebab-case (`ticket-category-form.tsx`), components in PascalCase, client-only files named by role (`*-form.tsx`, `*-dialog.tsx`, `*-list.tsx`, `*-toggle.tsx`).
- Group by feature under `components/<feature>/`; shared primitives stay in `components/ui` (shadcn) or `components/shared`.
- Props are typed with a small `type Props = {...}`; no prop drilling beyond two levels (compose with `children` instead).
- Use `next/link`, `next/image`, `next/font`. No raw `<a>` for internal links, no raw `<img>` for uploaded images.

## Rendering strategy (use Next.js features where they fit)

| Screen                                                   | Rendering                                           | Notes                                                                                      |
| -------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Landing, login, register                                 | Server component shell + client form                | Static where possible                                                                      |
| Dashboard, event pages (private)                         | Dynamic SSR (session cookies)                       | Data read in server components, streamed with `<Suspense>` + `loading.tsx`                 |
| Participants table                                       | SSR driven by `searchParams` (search, filter, page) | Only the search input is a client component (debounced `router.replace`)                   |
| Public event page `/event/[slug]`                        | SSR (seats remaining must be fresh)                 | `generateMetadata` for title/description/OG image, `notFound()` for unpublished            |
| Registration form on public page                         | Client island                                       | Submits to a server action, uses `useActionState` / `useTransition`                        |
| Landing page builder (reorder, add/remove, live preview) | Client component with local state                   | Saves through a server action; preview reuses the same section renderer as the public page |
| Success page                                             | SSR                                                 | Reads registration by code                                                                 |
| CSV export                                               | Route handler (`GET`)                               | Streams file, ownership-checked                                                            |

Also use: `loading.tsx` and `error.tsx` per route group, `not-found.tsx`, `revalidatePath` after mutations, `redirect()` after successful create, `useFormStatus`/`useTransition` for pending states.

## Backend standards (server actions and helpers)

- Keep every application URL in `src/lib/routes.ts`; use those constants for links, client navigation, redirects, revalidation and API requests. Keep the `proxy.ts` matcher as static literals for Next.js build-time analysis.
- Enforce role access at multiple server boundaries: `ORG` accounts may use organization event routes and mutations, while `ADMIN` accounts may use platform administration routes and actions. Proxy checks improve navigation, but layouts, queries, server actions and API handlers must independently enforce authorization.
- Derive organization ownership only from the Auth.js session and include that organization ID in every organization-scoped read and write.
- A server action is a thin entry point. It must not hold the business logic. Fixed shape:
  1. `requireOrg()` (authz)
  2. parse input with the Zod schema
  3. call service helpers
  4. `revalidatePath` / `redirect`
  5. return `{ ok, data } | { ok, error }`
- Business logic lives in small single-purpose helpers in `server/services/*`, each doing one thing and roughly 5-25 lines. If a function needs "and" in its description, split it.
- A function that grows past about 30 lines, nests deeper than 2 levels, or has more than 3 responsibilities must be split.
- Name helpers by what they do: `assertEventIsOpen`, `reserveSeat`, `releaseSeat`, `generateRegistrationCode`, `saveRegistration`, `sendConfirmationEmail`, `buildRegistrationSchema`, `getOwnedEvent`, `buildSlug`.
- Layers: `actions` -> `services` -> `models`. Actions never call models directly for anything beyond trivial reads; components never call services or models.
- Helpers throw a small typed `AppError` (with a user-safe message); the action catches it once and converts it into `{ ok: false, error }`. No try/catch inside every helper.
- Pure helpers (slug, code generation, schema building, CSV row formatting) must have no DB access so they are easy to test.

Example of the expected shape for registration:

```ts
// server/actions/registrations.ts
export async function registerParticipant(slug: string, input: unknown) {
  const event = await getPublishedEventBySlug(slug);
  assertEventIsOpen(event);

  const data = await parseRegistrationInput(event.id, input);
  await reserveSeat(event.id, data.ticketCategoryId);

  try {
    const registration = await saveRegistration(event.id, data);
    await sendConfirmationEmail(registration, event);
    return { ok: true, data: { code: registration.registrationCode } };
  } catch (error) {
    await releaseSeat(event.id, data.ticketCategoryId);
    return toActionError(error);
  }
}
```

## Next.js 16 specifics

- `params` and `searchParams` are Promises: `const { slug } = await params`.
- Route protection file is `proxy.ts` (not `middleware.ts`). Keep it light; real auth checks still happen in server code.
- `next lint` is gone. Run ESLint and TypeScript checks with `pnpm lint` (`eslint . && tsc --noEmit`).
- Turbopack is the default bundler; do not add webpack config.
- Do not turn on Cache Components or `"use cache"` unless asked. Use plain server rendering and `revalidatePath` after mutations.
- Node 20.9+ required.

## Workflow

- Make the smallest change that completes the task. Do not refactor unrelated files.
- After each task run `pnpm lint`, `pnpm typecheck` and fix everything.
- Suggest a commit message per task (`feat:`, `fix:`, `refactor:`, `chore:`).
- If a requirement is unclear, choose the simplest reasonable option and list the assumption so it can go in the README.
- Do not add dependencies without saying why.

## Definition of done for a feature

Works end to end, validated on server, ownership-checked, client components kept small and separate, no function over about 30 lines, handles loading/empty/error, responsive, lint and types clean, no leftover logs.

---

# .env.example (commit this; keep the real `.env.local` out of Git)

```
# MongoDB Atlas connection string
MONGODB_URI=

# Auth.js
AUTH_SECRET=            # generate: pnpm dlx auth secret
AUTH_URL=http://localhost:3000

# Email (Nodemailer SMTP)
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
EMAIL_FROM="Gatherly <events@example.com>"

# Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Admin seed (account access management)
ADMIN_NAME=Gatherly Platform Admin
ADMIN_EMAIL=
ADMIN_PHONE=
ADMIN_PASSWORD=
```

Add `.env*` to `.gitignore` except `.env.example`. On Atlas: allow `0.0.0.0/0` in Network Access for Vercel (or use the Vercel integration), and URL-encode special characters in the DB password.

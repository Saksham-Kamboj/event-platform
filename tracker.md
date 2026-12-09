# Event Platform Assignment Tracker

Last checked: 9 December 2026

Source documents:

- [Event Platform Hiring Assignment](./Event_Management_Hiring_Assignment.docx)
- [PLAN.md](./PLAN.md)
- [AGENTS.md](./AGENTS.md)

## Status legend

- **Completed**: implemented and wired through the relevant UI/action.
- **Partial**: some implementation exists, but the requirement is incomplete.
- **Pending**: no working implementation found in the current code.
- **Not required / known limitation**: intentionally out of assignment scope, but recorded for production follow-up.
- **Verify externally**: cannot be confirmed from the repository alone.

## Mandatory UI implementation rule

- Every new screen, form, table, card, button and interactive element must use **Tailwind CSS v4** and **shadcn/ui**.
- shadcn components must be used for standard primitives such as buttons, inputs, labels, textareas, selects, cards, alerts, tables and badges.
- Reusable colors, surfaces, borders, shadows, radii and interaction states belong in shared shadcn component variants. Pages should choose variants and use `className` mainly for layout and composition.
- Layout, spacing, typography, colors and responsive behavior must use Tailwind utility classes.
- Use a global subtle corner radius of `0.25rem` (4px) for cards, buttons, inputs and badges. Reserve fully round shapes for meaningful circles such as avatars and status dots.
- The light theme uses a soft lavender canvas, white card surfaces, an ink-violet sidebar, and violet/mint accents with clear hover and focus feedback.
- Plain CSS component styling is prohibited for new UI work. Existing `.btn`, `.field`, `.label`, `.surface` helpers are legacy styles and should be removed as screens are migrated.
- Inline `style` is prohibited unless it represents a genuinely dynamic theme value that cannot use Tailwind or shadcn tokens.

## Executive summary

| Area                              | Status    |
| --------------------------------- | --------- |
| Organization auth                 | Completed |
| Organization dashboard            | Completed |
| Event creation                    | Completed |
| Landing page builder              | Completed |
| Dynamic registration form builder | Completed |
| Ticket categories and capacity    | Completed |
| Publishing and public link        | Completed |
| Participant registration          | Completed |
| Event management dashboard        | Completed |
| Admin panel                       | Completed |
| RBAC and route registry           | Completed |
| UI/UX                             | Completed |
| shadcn/ui setup and usage         | Completed |
| Deliverables and deployment       | Partial   |

## 1. Organization registration and authentication

| Requirement                                        | Status    | Current evidence                                                                                                                                                                                                                          |
| -------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Organization sign-up: name, email, phone, password | Completed | [register-form.tsx](./src/components/forms/register-form.tsx), [auth.ts](./src/server/actions/auth.ts), [auth.ts](./src/lib/validations/auth.ts)                                                                                          |
| Optional organization description                  | Completed | Registration action stores the description                                                                                                                                                                                                |
| Organization logo in sign-up                       | Completed | Optional JPG, PNG or WebP logo is validated and uploaded to Cloudinary during registration; its secure URL is saved with the organization                                                                                                 |
| Password hashing                                   | Completed | bcrypt with 12 rounds in [auth.ts](./src/server/actions/auth.ts)                                                                                                                                                                          |
| Password reset                                     | Completed | Generic forgot-password response, IP/email limits, hashed 30-minute single-use token, atomic password update, Nodemailer SMTP email and session-version invalidation are implemented and tested.                                          |
| Duplicate organization email check                 | Completed | Registration action checks for an existing organization                                                                                                                                                                                   |
| Login                                              | Completed | Shared Auth.js credentials flow identifies the account role; configured demo buttons fill server-environment credentials in any deployment when both account fields are set.                                                              |
| Logout                                             | Completed | Sign-out form in [layout.tsx](<./src/app/(dashboard)/dashboard/layout.tsx>)                                                                                                                                                               |
| Route protection                                   | Completed | The proxy and nested dashboard layouts enforce role-specific routes; organization pages are guarded by the `ORG` role and admin pages by `ADMIN`                                                                                          |
| Organization-only dashboard and event access       | Completed | Dashboard queries filter by `organizationId`; [events.ts](./src/server/queries/events.ts) loads only owned events                                                                                                                         |
| Organization account activation/deactivation       | Completed | Admin bootstrap via `pnpm seed`; role-checked [organizations page](<./src/app/(dashboard)/dashboard/admin/organizations/page.tsx>) and server action manage status. Sessions recheck active status.                                       |
| Signed-in account profile and editing              | Completed | Shared [profile page](<./src/app/(dashboard)/dashboard/profile/page.tsx>) and [profile action](./src/server/actions/profile.ts) show and update the session-owned organization/admin name, email, phone, description and Cloudinary logo. |

## 2. Organization dashboard

| Requirement                         | Status    | Current evidence                                                                                                                                                                                                     |
| ----------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Total events created                | Completed | Counted in the organization-scoped [dashboard query](./src/server/queries/dashboard.ts)                                                                                                                              |
| Active/published events             | Completed | Counted using `PUBLISHED` status                                                                                                                                                                                     |
| Total registrations                 | Completed | Counted across event IDs owned by the organization                                                                                                                                                                   |
| Upcoming events                     | Completed | Session-scoped dashboard query lists future events and today's events that have not ended                                                                                                                            |
| Past events                         | Completed | Session-scoped dashboard query lists earlier events and today's events that have ended                                                                                                                               |
| Recent registrations                | Completed | Last five registrations are shown on the dashboard                                                                                                                                                                   |
| Quick create-event action           | Completed | Header and empty-state links open the create-event page                                                                                                                                                              |
| Organization events list            | Completed | The Events sidebar route opens an organization-scoped list with direct links to each event workspace                                                                                                                 |
| Route-aware sidebar                 | Completed | [event-workflow.ts](./src/lib/event-workflow.ts) supplies one ordered sequence for the workspace sidebar, overview tabs and event setup steps; existing event Details and Media have organization-scoped edit routes |
| Dashboard database failure recovery | Completed | [dashboard error boundary](<./src/app/(dashboard)/dashboard/error.tsx>) explains Atlas IP access and lets users retry                                                                                                |

## 3. Event creation

| Requirement                               | Status    | Current evidence                                                                                                                                                                                                                               |
| ----------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Event name, description and category      | Completed | [event-form.tsx](./src/components/forms/event-form.tsx) and [event.ts](./src/lib/validations/event.ts)                                                                                                                                         |
| Date and start/end time                   | Completed | Event form and event model                                                                                                                                                                                                                     |
| Venue/location and online/offline mode    | Completed | Form fields and event model                                                                                                                                                                                                                    |
| Organizer details and contact information | Completed | Organizer name, email and phone are collected                                                                                                                                                                                                  |
| Maximum registration limit                | Completed | Stored and enforced during registration                                                                                                                                                                                                        |
| Registration start/end dates              | Completed | Create/edit form validates IST date windows; registration action enforces them                                                                                                                                                                 |
| Event banner and logo                     | Completed | Authenticated upload route stores JPG/PNG/WebP assets in the session organization's Cloudinary folder; the public event page displays them                                                                                                     |
| Multiple event images                     | Completed | Up to eight JPG/PNG/WebP gallery images are uploaded to Cloudinary, validated and displayed on the public event page                                                                                                                           |
| Promotional video link                    | Completed | Optional HTTP(S) URL is validated, saved with the event and displayed as a public video link                                                                                                                                                   |
| Event edit action                         | Completed | Ownership-scoped update action and form are available in event settings                                                                                                                                                                        |
| Step-by-step event creation flow          | Completed | Creation uses Details and Media steps, then guides through Tickets, Form, Landing page and Publish                                                                                                                                             |
| Atomic default setup records              | Completed | [event-creation.ts](./src/server/services/event-creation.ts) creates the event, default ticket, identity fields and landing page in one transaction; standalone MongoDB uses compensating cleanup. Failure injection covers each child record. |

## 4. Landing page builder

| Requirement                                                   | Status    | Current evidence                                                                                                            |
| ------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------- |
| At least one layout/template                                  | Completed | Classic and editorial templates are selectable in the builder                                                               |
| Add or edit page headings and description                     | Completed | Headline and subheading are edited, validated, saved and rendered from landing-page data                                    |
| Custom banners and images                                     | Completed | Landing banners, section images, speaker images and sponsor logos upload to Cloudinary; image URLs are not entered manually |
| About section                                                 | Completed | Editable about section is rendered by the shared public-page renderer                                                       |
| Schedule, speakers, sponsors, venue, FAQ and contact sections | Completed | All seven section types have type-specific fields and public rendering                                                      |
| Reorder sections                                              | Completed | Sections can be added, removed, hidden and reordered; changes are saved by an ownership-checked server action               |
| Basic colors and fonts                                        | Completed | Accent color and font families are saved and applied to both preview and public page                                        |
| Preview before publishing                                     | Completed | Live preview uses the same renderer as the published event page                                                             |
| Two or more templates                                         | Completed | Classic and editorial templates are available                                                                               |
| Drag-and-drop reorder                                         | Completed | Keyboard-, mouse- and touch-operable drag-and-drop plus arrow controls                                                      |

## 5. Dynamic registration form builder

| Requirement                          | Status    | Current evidence                                                                                                                                              |
| ------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default name, email and phone fields | Completed | Created automatically in [events.ts](./src/server/actions/events.ts)                                                                                          |
| Add/remove custom fields             | Completed | Fields can be added, removed and reordered in the form builder and saved by an ownership-checked action                                                       |
| Required/optional fields             | Completed | Custom fields can be marked required or optional; identity fields remain required                                                                             |
| Short and long text fields           | Completed | Short text and textarea fields are configurable and rendered on the public form                                                                               |
| Email, phone and number fields       | Completed | Email and phone formats and numeric ranges are validated on both client and server                                                                            |
| Dropdown, radio and checkbox fields  | Completed | Single- and multiple-choice controls use configured options                                                                                                   |
| Date fields                          | Completed | Date inputs are rendered and checked as valid calendar dates                                                                                                  |
| Custom field options                 | Completed | Dropdown, radio and checkbox choices are editable and server-validated                                                                                        |
| Basic server validation              | Completed | The registration action builds a Zod schema from saved fields and validates before reserving ticket capacity                                                  |
| Custom validation rules              | Completed | Text length and numeric range rules are configurable and enforced by the generated Zod schema                                                                 |
| Public form appears dynamically      | Completed | The public page loads saved fields and renders matching inputs through [registration-form.tsx](./src/components/forms/registration-form.tsx)                  |
| File upload fields                   | Completed | Public file fields validate PDF/JPG/PNG/WebP content and a 5 MB total limit, then upload to authenticated Cloudinary delivery and save private file metadata. |

## 6. Ticket categories and capacity

| Requirement                            | Status    | Current evidence                                                                                                                                                                                                                                         |
| -------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Multiple ticket categories             | Completed | Organizations can add and edit multiple named categories on the event's Tickets step                                                                                                                                                                     |
| Category quantity                      | Completed | Quantities are editable and cannot be reduced below tickets already sold                                                                                                                                                                                 |
| Event-wide maximum registrations       | Completed | Event settings enforce the cap atomically and reject lowering it below completed registrations                                                                                                                                                           |
| Registration start/end dates           | Completed | Event settings expose IST opening/closing times; the action persists and enforces both                                                                                                                                                                   |
| Remaining seats on public page         | Completed | Public ticket options show remaining category capacity and respect the event-wide remaining limit                                                                                                                                                        |
| Stop when tickets are sold out         | Completed | Category reservation uses a conditional atomic update                                                                                                                                                                                                    |
| Stop after registration end date       | Completed | Registration action rejects requests before opening and after the close time                                                                                                                                                                             |
| Add/edit ticket categories             | Completed | Ownership-checked Zod action adds or updates categories and invalidates dashboard/public event data                                                                                                                                                      |
| Safe category archive/delete lifecycle | Completed | Zero-registration categories can be deleted, sold categories archive/restore with registration history preserved, active/last-usable guards block invalid removals and inactive registrations, UI confirms destructive actions and lifecycle tests pass. |

## 7. Publishing and public link

| Requirement                                 | Status    | Current evidence                                                                                                                                                  |
| ------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unique readable public slug                 | Completed | Slug generation and collision suffixing in [events.ts](./src/server/actions/events.ts)                                                                            |
| Concurrent slug collision retries and tests | Partial   | Creation retries duplicate-key collisions up to five times; concurrent collision, exhaustion and slug-update tests are not present.                               |
| Public page without login                   | Completed | Public route serves `PUBLISHED` and `CLOSED` events; drafts and cancelled events are unavailable                                                                  |
| Published event discovery                   | Completed | Homepage lists every `PUBLISHED` event with its organizer and a direct link to the public registration page                                                       |
| Full public landing page                    | Completed | Public event pages render saved templates, visible sections and event media using [landing-page-renderer.tsx](./src/components/landing/landing-page-renderer.tsx) |
| Fill registration form                      | Completed | Public event pages render the saved dynamic registration fields                                                                                                   |
| Pick ticket category                        | Completed | Public form submits a ticket category                                                                                                                             |
| Publish event                               | Completed | [event-publishing-controls.tsx](./src/components/forms/event-publishing-controls.tsx) calls the ownership-checked publish action                                  |
| Unpublish event                             | Completed | Event Settings returns published or closed events to draft; their public pages become unavailable                                                                 |
| Close registrations                         | Completed | Event Settings can close or reopen registrations while keeping the closed event page public                                                                       |

## 8. Participant registration

| Requirement                            | Status    | Current evidence                                                                                                                                                                                                                                 |
| -------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Save submitted fields                  | Completed | Name, email, phone and validated custom field values are saved in registration `answers`                                                                                                                                                         |
| Unique registration ID                 | Completed | Registration code is generated and stored                                                                                                                                                                                                        |
| Store selected ticket category         | Completed | Registration stores `ticketCategoryId`                                                                                                                                                                                                           |
| Confirmation page                      | Completed | [success page](./src/app/event/[slug]/success/[code]/page.tsx) reads and displays the registration                                                                                                                                               |
| Confirmation email                     | Completed | [email.ts](./src/lib/email.ts) sends through Nodemailer SMTP when SMTP settings and `EMAIL_FROM` are configured; delivery status appears on the success page                                                                                     |
| Duplicate email per event              | Completed | Unique DB index plus an application-level check                                                                                                                                                                                                  |
| Atomic category/event seat reservation | Completed | [registration-reservation.ts](./src/server/services/registration-reservation.ts) rechecks status, time windows, duplicate email, ticket/event capacity and creates the registration in one transaction; standalone fallback rolls back counters. |
| Downloadable QR ticket                 | Completed | [success page](./src/app/event/[slug]/success/[code]/page.tsx) generates and downloads a QR ticket containing the registration ID (bonus)                                                                                                        |

## 9. Event management dashboard

| Requirement                                     | Status    | Current evidence                                                                                                                                                |
| ----------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Total registrations per event                   | Completed | Overview page counts registrations                                                                                                                              |
| Registrations per ticket category               | Completed | Overview groups saved registrations by ticket category and shows remaining capacity                                                                             |
| Seats remaining                                 | Completed | Public and overview ticket data expose remaining capacity                                                                                                       |
| Registration chart                              | Completed | Bonus: overview plots daily registrations for the last 30 days                                                                                                  |
| View all participants                           | Completed | Server-filtered participant table paginates through all event registrations                                                                                     |
| View each participant's full details            | Completed | Owned detail page shows contact, ticket and custom answers, including file links                                                                                |
| Search by name/email/phone                      | Completed | URL-driven search is validated and scoped to the owned event                                                                                                    |
| Filter by ticket category                       | Completed | Participant filters support event-owned ticket categories                                                                                                       |
| Filter by registration date                     | Completed | Inclusive IST date range filters registrations                                                                                                                  |
| Export participants to CSV                      | Completed | Organization-checked CSV route with formula escaping                                                                                                            |
| CSV includes ticket category and custom answers | Completed | Export includes ticket name and saved custom answer columns                                                                                                     |
| Edit event details                              | Completed | Event Settings includes the ownership-checked edit form                                                                                                         |
| Edit landing page                               | Completed | The Landing page builder saves event-owned page sections and theme                                                                                              |
| Edit ticket categories                          | Completed | The Tickets step adds/updates event-owned categories                                                                                                            |
| Close registrations                             | Completed | Event Settings closes/reopens registrations; closed public pages remain visible                                                                                 |
| Publish/unpublish                               | Completed | Event Settings publishes and unpublishes with ownership-checked actions                                                                                         |
| Delete or cancel event                          | Completed | Organization owners can delete their draft or cancelled events with zero registrations from the event list or settings; all other owned events can be cancelled |

## 10. Admin panel

| Requirement                       | Status    | Current evidence                                                                                                                                                          |
| --------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin login                       | Completed | Organizations and admins use the shared `/login` form; Auth.js assigns the role and dashboard access is enforced server-side. Legacy `/admin/login` redirects to `/login` |
| View all organizations            | Completed | Role-checked admin query and `/dashboard/admin/organizations` reuse the shared logo/name/email identity display                                                           |
| View all events                   | Completed | Paginated admin event list at `/dashboard/admin/events` reuses the same logo/name/email identity display in its organization column                                       |
| View platform registration totals | Completed | Admin overview reports organization, event and registration counts                                                                                                        |
| Activate/deactivate organizations | Completed | Admin-only action updates organization access; Auth.js sessions recheck active status                                                                                     |
| Take down inappropriate events    | Completed | Admin-only action sets published/closed events to `CANCELLED`; admins can delete cancelled events only when they have zero registrations                                  |

## 11. UI/UX

| Requirement                      | Status    | Current evidence                                                                                                                                                                                       |
| -------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Professional responsive layout   | Completed | Landing, auth and dashboard layouts adapt across screen widths with Tailwind grid/flex breakpoints and shared shadcn components                                                                        |
| Responsive viewport verification | Partial   | User confirmed responsive behavior, but the plan's 375px/768px/1280px flow-by-flow checklist and evidence are not recorded.                                                                            |
| Accessibility audit              | Pending   | The plan's keyboard, focus, labeling, error announcement and contrast checks have not been recorded.                                                                                                   |
| Consistent compact spacing       | Completed | Shared cards and field groups use reduced spacing defaults; page gaps and paddings are aligned to a compact Tailwind spacing rhythm across screens                                                     |
| Client and server validation     | Completed | Organization, event, ticket and dynamic registration forms validate in the browser; server actions independently validate with Zod                                                                     |
| Loading states                   | Completed | Global, dashboard and event-route skeletons use shadcn Skeleton; shared Buttons expose pending spinners for actions                                                                                    |
| Empty states                     | Completed | Dashboard, participants, ticket setup and admin lists show explanatory empty states with relevant next actions                                                                                         |
| Clear error messages             | Completed | Field-level errors, inline Alerts and Sonner toasts are mounted globally; route error boundaries provide retry actions                                                                                 |
| Easy navigation                  | Completed | Dashboard routes, root-linked Gatherly sidebar logo with divider, ordered event workspace, persistent event selector, route-aware breadcrumbs and signed-in homepage identity lead to relevant screens |
| Mobile navigation                | Completed | Dashboard sidebar uses the shadcn Sheet on mobile and the header trigger opens it; navigation is scoped to the current event                                                                           |

## 12. shadcn/ui

| Requirement                                            | Status    | Current evidence                                                                                                                                            |
| ------------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| shadcn UI initialized                                  | Completed | [components.json](./components.json) configures Radix Nova and the `@/components` aliases                                                                   |
| shadcn UI primitives available                         | Completed | UI primitives exist under [src/components/ui/](./src/components/ui/)                                                                                        |
| shadcn Button                                          | Completed | Used by login, register, event, registration and publish forms                                                                                              |
| shadcn Input, Label and Textarea                       | Completed | Used across auth and event/registration forms                                                                                                               |
| shadcn Alert                                           | Completed | Used for form error states                                                                                                                                  |
| shadcn Card                                            | Completed | Used by the event creation form                                                                                                                             |
| Shared component variants                              | Completed | Button, Card and Badge variants own reusable visual styles; dashboard pages select variants instead of repeating control styles                             |
| shadcn Select/Table/Badge                              | Completed | [Common table](./src/components/shared/common-table.tsx) provides row numbering and optional row-action menus with Copy row ID first                        |
| shadcn dashboard-01 layout                             | Completed | Uses the block sidebar, mobile sheet, fixed header and independently scrollable content in [dashboard layout](<./src/app/(dashboard)/dashboard/layout.tsx>) |
| Minimal global corner radius                           | Completed | The `--radius` token in [globals.css](./src/app/globals.css) is 4px and component badges use the same subtle radius                                         |
| Tailwind utilities used everywhere for layout/styling  | Completed | Layout and responsive styling use Tailwind utilities; global CSS is limited to theme tokens and framework setup                                             |
| Full application migrated away from plain CSS controls | Completed | Legacy `.btn`, `.field`, `.label` and `.surface` helpers were removed; interactive controls and cards use shared shadcn/ui primitives                       |

## 13. Security and data handling

| Requirement                                                 | Status                        | Current evidence                                                                                                                                                                                                                                   |
| ----------------------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Password hashing                                            | Completed                     | Registration hashes passwords with bcrypt; login verifies the hash.                                                                                                                                                                                |
| Server-side organization ownership checks                   | Completed                     | Organization actions and queries derive access from the Auth.js session and scope event resources by `organizationId`; CSV export checks ownership too.                                                                                            |
| Zod validation on server inputs                             | Completed                     | Auth, profile, event, admin, ticket, registration-form, landing-page, upload, export and registration inputs are validated at their server boundary.                                                                                               |
| Secrets outside source code                                 | Completed                     | `.env*` is ignored except `.env.example`; configuration uses environment variables and no live secret value is committed.                                                                                                                          |
| Validated environment variables                             | Completed                     | [env.ts](./src/lib/env.ts) defines a shared Zod schema for database, Auth.js, app URL, Cloudinary, email and seed-admin settings; database, upload, email and seed code consume its parsed values.                                                 |
| CSV formula escaping                                        | Completed                     | [route.ts](./src/app/api/events/[eventId]/participants/export/route.ts) escapes values beginning with `=`, `+`, `-` and `@`.                                                                                                                       |
| Public page status handling                                 | Completed                     | [event-status.ts](./src/lib/event-status.ts) defines the shared visibility/registration matrix; public pages and registration actions apply it, with direct matrix tests.                                                                          |
| File upload type and size limits                            | Completed                     | Organization logos, event images and registration attachments validate file type and size; registration attachments also check file signatures and total upload size.                                                                              |
| MongoDB transaction for ticket reservation and registration | Completed with fallback limit | [registration-reservation.ts](./src/server/services/registration-reservation.ts) commits reservations and registration together when transactions are available; standalone MongoDB uses compensating rollback, which is not crash-safe.           |
| Private delivery for sensitive registration uploads         | Completed                     | New uploads use authenticated Cloudinary delivery and owner/admin-only streamed downloads. The migration dry run and apply scanned 3 registrations and found 0 Cloudinary URLs, so there were no legacy public attachments to convert.             |
| Rate limiting                                               | Partial                       | MongoDB-backed fixed windows cover login, signup, event registration, image uploads and password reset. Limits are hard-coded; server actions use safe responses rather than HTTP 429/Retry-After, and verification/lookup routes are not covered. |

## 14. Database design

| Requirement                                         | Status    | Current evidence                                                                                                                                                       |
| --------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MongoDB/Mongoose setup                              | Completed | Models for all core entities and cached DB connection                                                                                                                  |
| Organization model                                  | Completed | [organization.ts](./src/models/organization.ts)                                                                                                                        |
| Event model                                         | Completed | [event.ts](./src/models/event.ts)                                                                                                                                      |
| Landing page model                                  | Completed | [landing-page.ts](./src/models/landing-page.ts)                                                                                                                        |
| Dynamic form field model                            | Completed | [form-field.ts](./src/models/form-field.ts)                                                                                                                            |
| Ticket category model                               | Completed | [ticket-category.ts](./src/models/ticket-category.ts)                                                                                                                  |
| Registration model                                  | Completed | [registration.ts](./src/models/registration.ts)                                                                                                                        |
| Organization/event indexes                          | Completed | Organization and event indexes exist; additional review may be needed                                                                                                  |
| Registration unique event/email index               | Completed | Unique compound index in the registration model                                                                                                                        |
| Registration event/date index                       | Completed | Compound index exists                                                                                                                                                  |
| Production query/index audit and safe index rollout | Partial   | Core indexes exist; `{eventId, order}`, participant/admin query patterns, duplicate-index review and an explicit production index-check process remain to be verified. |

## 15. Documentation and deliverables

| Requirement                             | Status              | Current evidence                                                                                                                                                                                                      |
| --------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| README exists                           | Completed           | [README.md](./README.md)                                                                                                                                                                                              |
| Project overview and stack              | Completed           | README documents stack and database rationale                                                                                                                                                                         |
| Setup steps                             | Completed           | README documents installation and local run steps                                                                                                                                                                     |
| `.env.example`                          | Completed           | [.env.example](./.env.example)                                                                                                                                                                                        |
| Database/ER diagram                     | Completed           | Mermaid diagram exists in README                                                                                                                                                                                      |
| Features completed/skipped/known issues | Completed           | README includes implemented and remaining sections                                                                                                                                                                    |
| Assumptions                             | Completed           | README includes core assumptions                                                                                                                                                                                      |
| Test credentials                        | Completed           | README documents the local admin and organization credentials seeded from `.env.example`; both are explicitly development-only.                                                                                       |
| Live deployment link                    | Verified externally | [Production site](https://gatherly-event-platform.vercel.app/) returned 200; homepage and both published event pages rendered, login/register returned 200, and unauthenticated dashboard access redirected to login. |
| Demo video                              | Pending             | No demo video link is present                                                                                                                                                                                         |
| GitHub repository and commit history    | Completed           | Git remote `origin` points to [Saksham-Kamboj/event-platform](https://github.com/Saksham-Kamboj/event-platform); commit history is present locally.                                                                   |
| Seed/demo organization and event        | Completed           | [seed.ts](./scripts/seed.ts) creates the admin and, outside production, an organization, published event, ticket, default registration fields and landing page.                                                       |

## 16. Role-based access control and route registry

| Requirement                                     | Status    | Current evidence                                                                                                                                                                                                                           |
| ----------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Role-specific sidebar menus                     | Completed | [app-sidebar-data.ts](./src/components/dashboard/app-sidebar-data.ts) defines role-specific items; [app-sidebar.tsx](./src/components/dashboard/app-sidebar.tsx) keeps tools scoped to the selected owned event                            |
| Centralized route constants                     | Completed | [routes.ts](./src/lib/routes.ts) provides application URLs for links, redirects, revalidation and API requests; Next.js proxy matchers remain static literals                                                                              |
| Role-specific dashboard route protection        | Completed | [proxy.ts](./src/proxy.ts), the dashboard layout and role-specific admin/events layouts enforce dashboard route access                                                                                                                     |
| Server-side role and resource authorization     | Completed | [authz.ts](./src/server/authz.ts) guards organization actions/queries; admin queries/actions and both upload/export APIs require the matching role                                                                                         |
| Cross-role and cross-organization access denied | Completed | Organization reads/writes filter by the Auth.js organization ID; server authorization rejects cross-role access                                                                                                                            |
| RBAC and authorization-scope tests              | Completed | `pnpm test` covers role/path and session-scope cases, directly invokes organization/admin actions and upload/export APIs, verifies organization-scoped lookups, and tests that inactive/missing accounts lose privileged session identity. |

## Highest-priority pending items

1. Complete and record `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm test` and `pnpm build` in a pnpm-enabled environment; current environment lacked the pnpm command, so only direct TypeScript/ESLint/test commands have been run.
2. Implement the plan's remaining P1 work: concurrent-slug tests, event SEO metadata, streamed CSV export and admin audit logs.
3. Complete P2 hardening: index/query audit, structured observability, email idempotency/reliability, upload extension/signature test coverage and performance review.
4. Finish the plan's accessibility audit, record responsive checks at 375px/768px/1280px, and run the full organizer-to-participant end-to-end journey.
5. Complete production deployment verification for build, registration/email, Cloudinary upload/private download, rate-limit behavior and safe logs.
6. Record and link the required demo video.

The basic production smoke check passed and the legacy-file migration found no Cloudinary URLs to update in the three scanned registrations. The broader deployment checks above remain open. MongoDB multi-document transactions are used where supported; standalone fallback behavior and its process-crash limitation are documented in README. The GitHub repository and commit history are confirmed in the local Git metadata.

## Updated implementation plan follow-ups

Items below are the remaining gaps from [Gatherly_Updated_Implementation_Plan.md](./Gatherly_Updated_Implementation_Plan.md). P0 workflows 4.2–4.5 are implemented; event creation/registration use transactions where supported and a documented best-effort fallback otherwise.

| Plan section                                  | Status    | Remaining work and evidence                                                                                                                                                                                                                                                                                                               |
| --------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4.1 Install, lint, tests and production build | Partial   | Locally, lint/typecheck and build passed; all automated tests passed with a temporary preload workaround for Node 26's failing `os.userInfo()`. Frozen pnpm install remains unverified because pnpm/Corepack are unavailable in this environment.                                                                                         |
| 5.1 Private registration files                | Partial   | Authenticated delivery, ownership-checked download proxy and legacy migration are implemented; migration found 0 Cloudinary URLs in 3 registrations. Add authorized-owner/admin success, expiry and private-file integration coverage; verify existing public event images in production.                                                 |
| 5.2 Rate limiting                             | Partial   | Shared MongoDB fixed-window limits now cover password reset too. Make limits configurable, verify trusted proxy handling, and cover lookup/verification routes when added.                                                                                                                                                                |
| 5.3 Password reset                            | Completed | `/forgot-password` and `/reset-password` support generic account-safe responses, SHA-256 token hashes expiring after 30 minutes, atomic one-time password update, Nodemailer SMTP delivery, IP/email rate limits and JWT session-version invalidation. Lifecycle and account-enumeration tests pass.                                      |
| 5.5 Ticket category lifecycle                 | Completed | Safe zero-registration deletion, sold-category archive/restore with history preservation, inactive-category registration guards, last-usable-category protection on open events, UI confirmation dialogs and lifecycle tests are implemented.                                                                                             |
| 5.6 Concurrent slug handling                  | Partial   | Duplicate-key retry exists; add unit/integration tests for concurrent collisions, bounded retry exhaustion and slug behavior on edits.                                                                                                                                                                                                    |
| 5.7 SEO/social metadata                       | Pending   | Add event-specific canonical, Open Graph and Twitter metadata; verify draft/cancelled pages stay hidden from crawlers and inspect generated metadata.                                                                                                                                                                                     |
| 5.8 CSV scalability/safety                    | Partial   | Authorization and formula escaping exist, but export currently materializes registrations in memory. Stream/batch with stable ordering, cursor cleanup, robust control-prefix escaping and CSV edge/scale tests.                                                                                                                          |
| 5.9 Admin audit logs                          | Pending   | Add append-only admin action records, admin-only filters/pagination and authorization tests without sensitive data.                                                                                                                                                                                                                       |
| 6.1 Index/data integrity review               | Partial   | Review indexes against sort/filter patterns, remove duplicate patterns safely, add missing event/order indexes and document a non-destructive production index check.                                                                                                                                                                     |
| 6.2 Form schema history                       | Completed | Registrations persist `formFieldSnapshots` (`key`, `label`, `type`, `order`) at submission time; participant details and CSV exports render historical labels/types without reinterpreting old answers after rename, removal, reorder, or type changes, with legacy fallback and automated tests.                                         |
| 6.3 Observability/error handling              | Partial   | Add request correlation IDs, structured safe logs and monitoring/retry paths for DB, upload, registration and email failures.                                                                                                                                                                                                             |
| 6.4 Email reliability                         | Partial   | Nodemailer SMTP confirmation and delivery status exist; add retry/idempotency protection, safe provider message tracking and verify sandbox/production sender behavior.                                                                                                                                                                   |
| 6.5 Upload hardening                          | Partial   | Type/signature/size and ownership checks exist; verify extension agreement, failure cleanup and spoofed/oversized/unauthorized cases with tests.                                                                                                                                                                                          |
| 6.6 Performance review                        | Partial   | Audit pagination, projections, `.lean()`, N+1 queries, admin summary work, image sizing and revalidation against real query patterns.                                                                                                                                                                                                     |
| 7.1 Responsive verification                   | Partial   | User confirmed responsive behavior; record the requested 375px, 768px and 1280px checks for each listed flow.                                                                                                                                                                                                                             |
| 7.2 Accessibility                             | Pending   | Audit programmatic labels, required/error announcements, dialog focus, keyboard navigation, contrast, status cues and loading announcements.                                                                                                                                                                                              |
| 8.1 Unit test plan                            | Partial   | Add missing slug, dynamic schema, CSV escaping, upload spoof/size and token lifecycle tests alongside covered reservation/rate-limit behavior.                                                                                                                                                                                            |
| 8.2 Integration test plan                     | Partial   | Current tests use service/unit and mocked direct-boundary calls; add database-backed coverage for registration, ticket lifecycle, private file success, CSV content and admin actions/audit.                                                                                                                                              |
| 8.3 Full E2E assignment journey               | Partial   | Automated end-to-end journey test (`src/server/e2e-assignment-journey.test.ts`) covers org RBAC, event creation, ticket categories/lifecycle, form validation/snapshots, publish/close rules, reservation, confirmation email, QR generation, CSV columns and cross-org isolation; manual live browser walkthrough and demo video remain. |
| 9.1 Environment documentation                 | Partial   | Validate `.env.example` required/optional status and ensure README documents each variable without exposing values.                                                                                                                                                                                                                       |
| 9.2 Full production verification              | Partial   | Basic GET smoke passed. Still verify production build, Atlas access/least privilege, Auth.js configuration, media uploads/private downloads, email delivery, registration and rate limits.                                                                                                                                                |
| 9.3 Submission                                | Partial   | Repository, README and live URL are present; create and link the required 3–5 minute demo video.                                                                                                                                                                                                                                          |

## Bonus items

| Bonus                              | Status    |
| ---------------------------------- | --------- |
| Admin panel                        | Completed |
| QR ticket                          | Completed |
| Drag-and-drop landing-page reorder | Completed |
| Multiple landing-page templates    | Completed |
| Registration analytics/chart       | Completed |
| File upload form fields            | Completed |
| Automated tests                    | Partial   |

# Code Duplication & Common Functionality Refactoring Report

**Project:** Event Management & Registration Platform (`event-platform-main`)  
**Review basis:** Uploaded ZIP source code  
**Scope:** TypeScript/TSX application source (`src/`), server actions/services/uploads, models, validation schemas and route/page components.  
**Goal:** Remove duplicated implementation and make each shared functionality have one reusable source of truth.

> **Important:** “0 code duplication” should mean zero duplicated business rules/implementations. Repeated imports, JSX syntax, small layout differences and intentionally separate security checks are not automatically defects. Do not merge code only to reduce a duplication metric if it makes the code less clear or weakens authorization.

---

## 1. Executive summary

The project already has a reasonably separated structure (`server/actions`, `server/services`, `server/queries`, `components`, `lib`, `models`). However, the review found several concrete duplication/refactoring opportunities:

| Priority | Finding                                                          |                Files involved | Recommendation                                                                               |
| -------- | ---------------------------------------------------------------- | ----------------------------: | -------------------------------------------------------------------------------------------- |
| P0       | Mongo duplicate-key detection copied in multiple actions         |                       3 files | One shared Mongo error utility                                                               |
| P0       | Cloudinary configuration repeated                                | 3 upload entry points/modules | One shared Cloudinary server utility                                                         |
| P1       | Registration field type enum duplicated between Zod and Mongoose |                       2 files | One shared constant imported by both                                                         |
| P1       | Organization access + event ownership lookup repeated            |       Multiple server actions | Shared authorization/owned-event helper, preserving server-side checks                       |
| P1       | Dashboard statistic card markup duplicated                       |                       2 pages | Shared `DashboardStats` component                                                            |
| P2       | Auth/profile forms repeat validation/error/submission patterns   |             5 form components | Extract shared form error mapping and submission helpers; keep form-specific fields separate |
| P2       | Event form field groups repeat dropdown/field composition        |                  3 components | Reuse shared field primitives/configuration where markup is truly identical                  |
| P2       | Loading skeleton card patterns repeated                          |              2+ loading files | Shared skeleton components only for identical structures                                     |

**Overall conclusion:** The source is not at zero duplication. The strongest confirmed duplicates are listed below with exact locations and implementation guidance.

---

## 2. Confirmed duplicate implementations

### DUP-001 — MongoDB duplicate-key error checker

**Priority:** P0  
**Type:** Exact duplicated function  
**Files and locations:**

- `src/server/actions/events.ts` — lines 77–85
- `src/server/actions/ticket-categories.ts` — lines 102–110
- `src/server/actions/registrations.ts` — lines 47–55

All three files implement the same check:

```ts
function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}
```

**Why this is duplication:** The same MongoDB error interpretation is independently maintained in three modules.

**Required change:**

1. Create `src/lib/mongo-errors.ts` (or `src/server/utils/mongo-errors.ts`).
2. Move the checker there and export it.
3. Import the same helper in all three files.
4. Delete all three local copies.
5. Keep the existing caller-specific behavior unchanged:
   - Event creation should continue retrying slug collisions.
   - Ticket category actions should continue returning their existing conflict response.
   - Registration should continue returning its existing registration conflict response.

**Acceptance criteria:** There must be only one implementation of Mongo duplicate-key detection in the project.

---

### DUP-002 — Cloudinary configuration repeated

**Priority:** P0  
**Type:** Exact repeated configuration block  
**Files and locations:**

- `src/app/api/upload/route.ts` — lines 118–131
- `src/server/uploads/organization-logo.ts` — lines 6–19
- `src/server/uploads/registration-files.ts` — lines 53–66

The same configuration is repeated:

```ts
cloudinary.config({
  cloud_name: environment.data.CLOUDINARY_CLOUD_NAME,
  api_key: environment.data.CLOUDINARY_API_KEY,
  api_secret: environment.data.CLOUDINARY_API_SECRET,
  secure: true,
});
```

The environment validation is also repeated in the two upload modules and the API route.

**Required change:**

1. Create one server-only utility, e.g. `src/server/uploads/cloudinary-client.ts`.
2. Put Cloudinary environment validation and `cloudinary.config(...)` in that utility.
3. Export a single function such as `getConfiguredCloudinary()`.
4. Use it from:
   - API image upload route
   - Organization logo upload/delete
   - Registration file upload/delete
5. Preserve current error contracts. The API route should still return its current HTTP error response when configuration is missing; service callers should still throw an appropriate typed error.
6. Do not move authorization, rate limiting, file validation or upload-folder decisions into the shared configuration helper.

**Acceptance criteria:** Cloudinary credentials/configuration are read and configured in one place. Upload-specific behavior remains in its relevant service.

---

### DUP-003 — Registration field types declared twice

**Priority:** P1  
**Type:** Duplicated business enum / source-of-truth issue  
**Files and locations:**

- `src/lib/validations/registration-form.ts` — lines 3–14
- `src/models/form-field.ts` — lines 12–26

The same list is present in both locations:

```ts
"text",
"textarea",
"email",
"phone",
"number",
"select",
"radio",
"checkbox",
"date",
"file",
```

**Why this matters:** Adding or removing a registration field type requires changing multiple files. If one is missed, application validation and database validation can disagree.

**Required change:**

1. Move the constant to a neutral shared module, e.g. `src/lib/constants/registration-fields.ts`.
2. Export it as a readonly tuple (`as const`).
3. Import it into the Zod validation schema.
4. Import the same constant into the Mongoose schema enum.
5. Keep the inferred TypeScript type derived from the tuple.

**Acceptance criteria:** The list of supported registration field types must exist only once.

---

## 3. Common functionality that should be extracted

### REF-001 — Organization access and event ownership

**Priority:** P1  
**Files confirmed:**

- `src/server/actions/events.ts` — repeated `getOrganizationAccess()` calls at lines 24, 130, 253, 283, 318, 353 and 389.
- `src/server/actions/ticket-categories.ts` — line 118 and further action entry points.
- `src/server/actions/landing-pages.ts` — lines 13–17.
- `src/server/actions/registration-forms.ts` — lines 16–20.

The same access pattern appears repeatedly:

```ts
const access = await getOrganizationAccess();
if (!access)
  return { ok: false as const, error: "Organization access is required" };
const organizationId = access.organizationId;
```

Landing page and registration form actions also repeat the same event ownership query:

```ts
const event = await EventModel.findOne({
  _id: parsedEventId.data,
  organizationId,
})
  .select("slug")
  .lean();

if (!event) return { ok: false as const, error: "Event not found" };
```

**Required change:**

1. Inspect `src/server/authz.ts` and `src/server/authorization-scope.ts` first. Extend the existing authorization layer instead of creating a competing one.
2. Add a shared helper for retrieving an organization-owned event by validated event ID.
3. Return the minimum data each caller needs (for example, event ID and slug).
4. Reuse the helper from landing page, registration form, ticket category and other applicable organization actions.
5. If a common action-result helper is introduced, preserve the existing response types and error messages.

**Security requirement:** Do not remove or weaken server-side organization ownership checks. Every mutation must remain scoped to the authenticated organization. Do not rely on hidden UI controls or client-provided organization IDs.

**Do not blindly combine:** Some event actions have different lookup projections, status requirements or mutation rules. Share the common ownership primitive, not the entire action implementation.

---

### REF-002 — Dashboard statistic cards

**Priority:** P1  
**Files:**

- `src/app/(dashboard)/dashboard/page.tsx` — lines 74–90
- `src/app/(dashboard)/dashboard/admin/page.tsx` — lines 76–92

Both pages render the same statistic-card structure:

- `Card`
- `CardHeader`
- `CardDescription`
- icon container
- `CardContent`
- formatted statistic value

Only the data, number of columns and labels differ.

**Required change:**

1. Create `src/components/dashboard/dashboard-stats.tsx`.
2. Accept a typed array of `{ label, value, icon, tone }`.
3. Accept a layout/className prop for the required grid columns.
4. Render the card markup once.
5. Replace both page-level repeated maps with the shared component.

**Acceptance criteria:** The statistic card UI is implemented once, while organization and admin dashboards continue displaying their own data.

---

### REF-003 — Form validation error mapping

**Priority:** P2  
**Files to inspect/refactor:**

- `src/components/forms/login-form.tsx`
- `src/components/forms/register-form.tsx`
- `src/components/forms/forgot-password-form.tsx`
- `src/components/forms/reset-password-form.tsx`
- `src/components/forms/profile-form.tsx`

These forms use similar patterns for:

- Zod `safeParse`
- iterating over `parsed.error.issues`
- mapping the first issue for each field into a `Record<string, string>`
- clearing errors on input change
- showing a general error and field-level errors
- transition/pending handling and toast messages

**Required change:**

1. Create a small shared utility such as `src/lib/validation-errors.ts` for converting Zod issues into field errors.
2. Reuse it in the forms where the behavior matches.
3. If a shared hook is justified, keep it generic and typed; do not make a large form framework for five small forms.
4. Keep field rendering and submit actions specific to each form.
5. Preserve current validation messages, server errors, loading states and toast behavior.

**Acceptance criteria:** The same Zod issue-to-field-error algorithm must not be copied across forms.

---

### REF-004 — Event form field composition

**Priority:** P2  
**Files:**

- `src/components/forms/event-basic-fields.tsx`
- `src/components/forms/event-contact-fields.tsx`
- `src/components/forms/event-media-fields.tsx`

The files share imports and repeated field/dropdown composition patterns. This is not sufficient evidence that the entire components should be merged.

**Required change:**

1. Compare repeated JSX blocks inside these three files.
2. Extract only identical field wrappers, labels, descriptions, error rendering or dropdown option rendering.
3. Keep basic details, contact details and media-specific behavior in their own components.
4. Avoid passing many boolean props into one giant component.

**Acceptance criteria:** Common field UI is reusable, but the event form remains separated by responsibility.

---

### REF-005 — Loading skeleton patterns

**Priority:** P2  
**Files confirmed:**

- `src/app/(dashboard)/dashboard/loading.tsx` — lines 15–25 and 27–40
- `src/app/(dashboard)/dashboard/events/[eventId]/loading.tsx` — lines 10–20 and 22–25

Both use repeated card/header/value skeleton patterns. Their overall page layouts are different.

**Required change:**

1. Extract a reusable statistic-card skeleton if the same shape is used elsewhere.
2. Extract a repeated list-row skeleton only if the exact same row layout occurs in multiple loading files.
3. Keep route-specific loading composition in each route.

**Acceptance criteria:** Identical skeleton units are shared; route-specific layouts are not forced into one generic component.

---

## 4. Refactoring rules for the developer

Apply these rules throughout the repository, not only to the findings above:

1. **One source of truth:** Shared enums, constants, validation rules, error interpretation and configuration must be defined once.
2. **One implementation per business operation:** If two modules perform the same business operation, move the operation into a shared service and call it from both.
3. **Shared UI components:** Repeated JSX structures with the same behavior and appearance should use one component.
4. **Keep different responsibilities separate:** Similar-looking components with different behavior should not be merged just to reduce line count.
5. **No circular dependencies:** Keep dependency direction sensible: UI → actions/queries; actions → services/utilities/models; shared constants/utilities must not import page components.
6. **Server-side security stays server-side:** Every organization-owned read and write must continue checking the authenticated organization.
7. **Preserve behavior:** Do not change routes, API response shapes, validation messages, database fields, registration capacity rules, ticket rules, event publishing behavior or email behavior during a duplication-only refactor.
8. **No premature abstraction:** A component/helper should be extracted when it represents genuinely shared behavior, not just because two files have similar imports.
9. **No dead code:** Remove old local implementations and unused imports after moving code.
10. **No broad rewrites:** Refactor in small groups and run tests after each group.

---

## 5. Suggested target structure

Use existing folders where possible. Do not move unrelated files just to match this example.

```text
src/
  lib/
    constants/
      registration-fields.ts
    mongo-errors.ts
    validation-errors.ts

  server/
    authz.ts
    services/
      ...existing services
    uploads/
      cloudinary-client.ts
      organization-logo.ts
      registration-files.ts

  components/
    dashboard/
      dashboard-stats.tsx
      ...existing components
```

Before adding a helper, search the repository for an existing equivalent and extend it if appropriate.

---

## 6. Implementation order

| Step | Work                                    | Expected result                                         |
| ---- | --------------------------------------- | ------------------------------------------------------- |
| 1    | DUP-001 Mongo error helper              | One duplicate-key checker                               |
| 2    | DUP-002 Cloudinary configuration helper | One Cloudinary configuration source                     |
| 3    | DUP-003 Registration field constants    | One field-type list                                     |
| 4    | REF-001 Organization-owned event helper | Shared ownership lookup without weakening authorization |
| 5    | REF-002 Dashboard stats component       | One stats-card implementation                           |
| 6    | REF-003 Zod error mapper                | One validation error mapping algorithm                  |
| 7    | REF-004 Event form field primitives     | Shared repeated field UI                                |
| 8    | REF-005 Loading skeleton units          | Shared identical skeleton units                         |
| 9    | Repository-wide scan                    | Find remaining repeated business logic and JSX blocks   |

---

## 7. Required verification after changes

Run from the project root:

```bash
pnpm lint
pnpm test
pnpm build
pnpm format:check
```

Also verify manually:

- Organization A cannot read or update Organization B's events.
- Ticket category changes still enforce event ownership and capacity rules.
- Registration still prevents over-capacity registrations and duplicate registrations.
- Event slug collision retry still works.
- Cloudinary image, organization-logo and registration-file upload/delete flows still work.
- Dynamic registration field types remain accepted by both Zod and Mongoose.
- Organization and admin dashboard statistics still render correctly.
- Login, registration, forgot-password, reset-password and profile forms still show the correct field errors.
- Public event page, registration confirmation and participant export still work.

If any command fails before the refactor, record the baseline failure. Do not hide pre-existing failures as refactor regressions.

---

## 8. Definition of done

The refactor is complete only when:

- [ ] Mongo duplicate-key detection has one implementation.
- [ ] Cloudinary configuration has one implementation.
- [ ] Registration field types have one source of truth.
- [ ] Shared organization/event authorization logic is centralized without removing ownership checks.
- [ ] Dashboard stat-card markup has one implementation.
- [ ] Shared Zod error mapping has one implementation.
- [ ] Identical repeated form and loading UI has been extracted where appropriate.
- [ ] Old duplicate implementations and unused imports are removed.
- [ ] No behavior, API contract, schema or UI flow has unintentionally changed.
- [ ] Lint, tests, build and formatting checks pass.
- [ ] A final duplicate scan has been run and remaining matches are reviewed and documented.

**Important:** A duplication scanner may still report repeated imports, generated UI primitives, test fixtures, similar-but-not-identical JSX, or intentionally repeated security checks. Review each result manually. Do not claim “0 duplication” solely because a scanner reports zero matches at one configured threshold.

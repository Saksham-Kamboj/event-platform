import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildExportAnswerColumns,
  createRegistrationFieldSnapshots,
  resolveParticipantAnswerFields,
} from "@/server/services/registration-form-history";

test("createRegistrationFieldSnapshots captures custom fields in order without identity fields", () => {
  const snapshots = createRegistrationFieldSnapshots([
    { key: "email", label: "Email address", type: "email", order: 1 },
    { key: "custom_role", label: "Role", type: "select", order: 4 },
    { key: "name", label: "Full name", type: "text", order: 0 },
    { key: "custom_org", label: "Company", type: "text", order: 3 },
    { key: "phone", label: "Phone number", type: "phone", order: 2 },
  ]);

  assert.deepEqual(snapshots, [
    { key: "custom_org", label: "Company", type: "text", order: 0 },
    { key: "custom_role", label: "Role", type: "select", order: 1 },
  ]);
});

test("participant details keep historical labels, order, and types after rename, removal, reorder, and type change", () => {
  const registrationSnapshots = createRegistrationFieldSnapshots([
    { key: "custom_size", label: "T-Shirt Size", type: "select", order: 3 },
    { key: "custom_notes", label: "Dietary Notes", type: "text", order: 4 },
    { key: "custom_badge", label: "Badge Bio", type: "text", order: 5 },
  ]);

  const currentFieldsAfterEdits = [
    // Reordered, renamed, type-changed, and custom_notes removed
    {
      key: "custom_badge",
      label: "Badge Upload",
      type: "file" as const,
      order: 3,
    },
    {
      key: "custom_size",
      label: "Jacket Size",
      type: "text" as const,
      order: 4,
    },
  ];

  const resolved = resolveParticipantAnswerFields({
    snapshots: registrationSnapshots,
    currentFields: currentFieldsAfterEdits,
    answers: {
      custom_size: "M",
      custom_notes: "Vegetarian",
      custom_badge: "Speaker & OSS maintainer",
    },
  });

  assert.deepEqual(resolved, [
    { key: "custom_size", label: "T-Shirt Size", type: "select" },
    { key: "custom_notes", label: "Dietary Notes", type: "text" },
    { key: "custom_badge", label: "Badge Bio", type: "text" },
  ]);
});

test("CSV export preserves removed field labels and isolates renamed or type-changed fields", () => {
  const oldSnapshots = createRegistrationFieldSnapshots([
    { key: "custom_size", label: "T-Shirt Size", type: "select", order: 3 },
    { key: "custom_notes", label: "Dietary Notes", type: "text", order: 4 },
    { key: "custom_doc", label: "Student ID", type: "file", order: 5 },
  ]);

  const newSnapshots = createRegistrationFieldSnapshots([
    { key: "custom_size", label: "Jacket Size", type: "select", order: 3 },
    { key: "custom_doc", label: "Student ID", type: "text", order: 4 },
  ]);

  const currentFields = [
    {
      key: "custom_size",
      label: "Jacket Size",
      type: "select" as const,
      order: 3,
    },
    { key: "custom_doc", label: "Student ID", type: "text" as const, order: 4 },
  ];

  const oldRegistration = {
    id: "reg-1",
    snapshots: oldSnapshots,
    answers: new Map<string, unknown>([
      ["custom_size", "L"],
      ["custom_notes", "Vegan"],
      ["custom_doc", { kind: "registration-file" }],
    ]),
  };
  const newRegistration = {
    id: "reg-2",
    snapshots: newSnapshots,
    answers: new Map<string, unknown>([
      ["custom_size", "XL"],
      ["custom_doc", "ID-2026-99"],
    ]),
  };

  const { columns, getCellForRegistration } = buildExportAnswerColumns({
    currentFields,
    registrations: [oldRegistration, newRegistration],
  });

  assert.deepEqual(
    columns.map((column) => column.label),
    ["Jacket Size", "Student ID", "T-Shirt Size", "Dietary Notes"],
  );

  // Old registration keeps answers under historical labels and original file type
  assert.deepEqual(
    columns.map((column) => getCellForRegistration(oldRegistration, column)),
    [
      { value: undefined, isFileField: false },
      { value: { kind: "registration-file" }, isFileField: true },
      { value: "L", isFileField: false },
      { value: "Vegan", isFileField: false },
    ],
  );

  // New registration keeps answers under current labels and text type
  assert.deepEqual(
    columns.map((column) => getCellForRegistration(newRegistration, column)),
    [
      { value: "XL", isFileField: false },
      { value: "ID-2026-99", isFileField: false },
      { value: undefined, isFileField: false },
      { value: undefined, isFileField: false },
    ],
  );
});

test("legacy registrations without snapshots fall back cleanly to current fields and remaining keys", () => {
  const resolved = resolveParticipantAnswerFields({
    snapshots: undefined,
    currentFields: [
      { key: "custom_org", label: "Organization", type: "text", order: 3 },
    ],
    answers: {
      custom_org: "Gatherly",
      custom_deleted: "Legacy answer",
    },
  });

  assert.deepEqual(resolved, [
    { key: "custom_org", label: "Organization", type: "text" },
    { key: "custom_deleted", label: "custom_deleted", type: undefined },
  ]);
});

import { z } from "zod";
import {
  registrationFieldTypes,
  type RegistrationField,
  type RegistrationFieldType,
} from "@/lib/validations/registration-form";

const identityFieldKeys = new Set(["name", "email", "phone"]);

export const registrationFieldSnapshotSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(registrationFieldTypes),
  order: z.number().int().min(0),
});

export type RegistrationFieldSnapshot = z.infer<
  typeof registrationFieldSnapshotSchema
>;

type RegistrationSnapshotFieldKey = "key" | "label" | "type" | "order";

export type ResolvedAnswerField = {
  key: string;
  label: string;
  type?: RegistrationFieldType;
};

export type ExportAnswerColumn = {
  id: string;
  key: string;
  label: string;
  defaultType?: RegistrationFieldType;
};

const snapshotArraySchema = z.array(registrationFieldSnapshotSchema);

/** Checks whether a form-field key identifies a standard attendee field. */
export function isIdentityFieldKey(key: string) {
  return identityFieldKeys.has(key);
}

/**
 * Captures the custom registration form schema at submission time so future
 * edits cannot alter or obscure historical participant answers.
 */
export function createRegistrationFieldSnapshots(
  fields: readonly Pick<RegistrationField, RegistrationSnapshotFieldKey>[],
): RegistrationFieldSnapshot[] {
  return fields
    .filter((field) => !isIdentityFieldKey(field.key))
    .slice()
    .sort((left, right) => left.order - right.order)
    .map((field, index) => ({
      key: field.key,
      label: field.label,
      type: field.type,
      order: index,
    }));
}

/** Parses the registration field snapshots input into its supported shape. */
export function parseRegistrationFieldSnapshots(
  value: unknown,
): RegistrationFieldSnapshot[] {
  const parsed = snapshotArraySchema.safeParse(value);
  if (!parsed.success) return [];
  return parsed.data.slice().sort((left, right) => left.order - right.order);
}

/**
 * Resolves participant detail fields using the registration's stored snapshot
 * first, falling back to current fields only for legacy records without one.
 */
export function resolveParticipantAnswerFields({
  snapshots,
  currentFields,
  answers,
}: {
  snapshots: unknown;
  currentFields: readonly Pick<
    RegistrationField,
    "key" | "label" | "type" | "order"
  >[];
  answers: Record<string, unknown>;
}): ResolvedAnswerField[] {
  const customCurrentFields = currentFields
    .filter((field) => !isIdentityFieldKey(field.key))
    .slice()
    .sort((left, right) => left.order - right.order);
  const currentByKey = new Map(
    customCurrentFields.map((field) => [field.key, field]),
  );

  const parsedSnapshots = parseRegistrationFieldSnapshots(snapshots).filter(
    (field) => !isIdentityFieldKey(field.key),
  );

  if (parsedSnapshots.length > 0) {
    const snapshotKeys = new Set(parsedSnapshots.map((field) => field.key));
    const extraKeys = Object.keys(answers).filter(
      (key) => !isIdentityFieldKey(key) && !snapshotKeys.has(key),
    );
    return [
      ...parsedSnapshots.map((field) => ({
        key: field.key,
        label: field.label,
        type: field.type,
      })),
      ...extraKeys.map((key) => {
        const current = currentByKey.get(key);
        return {
          key,
          label: current?.label ?? key,
          type: current?.type,
        };
      }),
    ];
  }

  const knownKeys = new Set(customCurrentFields.map((field) => field.key));
  const removedKeys = Object.keys(answers).filter(
    (key) => !isIdentityFieldKey(key) && !knownKeys.has(key),
  );
  return [
    ...customCurrentFields.map((field) => ({
      key: field.key,
      label: field.label,
      type: field.type,
    })),
    ...removedKeys.map((key) => ({ key, label: key, type: undefined })),
  ];
}

/** Creates a stable spreadsheet column identifier from a field key and label. */
function columnId(key: string, label: string) {
  return `${key}\0${label}`;
}

/**
 * Builds CSV export columns preserving historical labels across form edits and
 * resolves each cell against the registration's own snapshot when available.
 */
export function buildExportAnswerColumns({
  currentFields,
  registrations,
}: {
  currentFields: readonly Pick<
    RegistrationField,
    "key" | "label" | "type" | "order"
  >[];
  registrations: readonly {
    id: string;
    snapshots: unknown;
    answers: Map<string, unknown>;
  }[];
}) {
  const customCurrentFields = currentFields
    .filter((field) => !isIdentityFieldKey(field.key))
    .slice()
    .sort((left, right) => left.order - right.order);

  const columns: ExportAnswerColumn[] = [];
  const seenColumns = new Set<string>();
  const currentByKey = new Map<
    string,
    Pick<RegistrationField, "key" | "label" | "type">
  >();

  /** Adds a custom-answer column while avoiding duplicate spreadsheet identifiers. */
  function addColumn(
    key: string,
    label: string,
    defaultType?: RegistrationFieldType,
  ) {
    const id = columnId(key, label);
    if (seenColumns.has(id)) return;
    seenColumns.add(id);
    columns.push({ id, key, label, defaultType });
  }

  for (const field of customCurrentFields) {
    currentByKey.set(field.key, field);
    addColumn(field.key, field.label, field.type);
  }

  const snapshotsByRegistration = new Map<
    string,
    Map<string, RegistrationFieldSnapshot>
  >();

  for (const registration of registrations) {
    const parsedSnapshots = parseRegistrationFieldSnapshots(
      registration.snapshots,
    ).filter((field) => !isIdentityFieldKey(field.key));
    const snapshotMap = new Map<string, RegistrationFieldSnapshot>();
    for (const snapshot of parsedSnapshots) {
      snapshotMap.set(snapshot.key, snapshot);
      addColumn(snapshot.key, snapshot.label, snapshot.type);
    }
    snapshotsByRegistration.set(registration.id, snapshotMap);
  }

  for (const registration of registrations) {
    const snapshotMap = snapshotsByRegistration.get(registration.id);
    for (const key of registration.answers.keys()) {
      if (isIdentityFieldKey(key)) continue;
      if (snapshotMap?.has(key) || currentByKey.has(key)) continue;
      addColumn(key, key);
    }
  }

  /** Returns the cell for registration value or record to its caller. */
  function getCellForRegistration(
    registration: {
      id: string;
      answers: Map<string, unknown>;
    },
    column: ExportAnswerColumn,
  ) {
    const snapshotMap = snapshotsByRegistration.get(registration.id);
    const snapshot = snapshotMap?.get(column.key);
    if (snapshot) {
      if (snapshot.label !== column.label) {
        return { value: undefined, isFileField: false };
      }
      return {
        value: registration.answers.get(column.key),
        isFileField: snapshot.type === "file",
      };
    }

    if (snapshotMap && snapshotMap.size > 0) {
      const value = registration.answers.get(column.key);
      if (value === undefined) return { value: undefined, isFileField: false };
      const current = currentByKey.get(column.key);
      if (current && current.label !== column.label) {
        return { value: undefined, isFileField: false };
      }
      return {
        value,
        isFileField: (current?.type ?? column.defaultType) === "file",
      };
    }

    const current = currentByKey.get(column.key);
    const expectedLabel = current?.label ?? column.key;
    if (expectedLabel !== column.label) {
      return { value: undefined, isFileField: false };
    }
    return {
      value: registration.answers.get(column.key),
      isFileField: (current?.type ?? column.defaultType) === "file",
    };
  }

  return { columns, getCellForRegistration };
}

"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerItem,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import {
  registrationFieldTypes,
  type RegistrationField,
  type RegistrationFieldType,
} from "@/lib/validations/registration-form";

const typeLabels: Record<RegistrationFieldType, string> = {
  text: "Short text",
  textarea: "Long text",
  email: "Email",
  phone: "Phone",
  number: "Number",
  select: "Dropdown",
  radio: "Radio",
  checkbox: "Checkboxes",
  date: "Date",
  file: "File upload",
};

type Props = {
  field: RegistrationField;
  index: number;
  total: number;
  fieldErrors: Record<string, string>;
  onChange: (field: RegistrationField) => void;
  onMove: (from: number, to: number) => void;
  onRemove: (key: string) => void;
};

/** Identifies attendee fields that are always present and cannot be removed. */
function isDefaultField(key: string) {
  return ["name", "email", "phone"].includes(key);
}

/** Checks whether a field type needs configurable choice options. */
function isChoiceType(type: RegistrationFieldType) {
  return ["select", "radio", "checkbox"].includes(type);
}

/** Renders one editable registration field and its type-specific validation controls. */
export function RegistrationFieldCard({
  field,
  index,
  total,
  fieldErrors,
  onChange,
  onMove,
  onRemove,
}: Readonly<Props>) {
  const isDefault = isDefaultField(field.key);
  const labelId = `registration-field-${field.key}-label`;
  const labelErrorId = `${labelId}-error`;
  const optionsErrorId = `${labelId}-options-error`;
  const validationErrorId = `${labelId}-validation-error`;
  const minErrorId = `${labelId}-min-error`;
  const maxErrorId = `${labelId}-max-error`;
  const minLengthErrorId = `${labelId}-min-length-error`;
  const maxLengthErrorId = `${labelId}-max-length-error`;

  /** Updates one numeric validation constraint while preserving the other constraints. */
  function updateValidation(
    key: keyof RegistrationField["validation"],
    value: string,
  ) {
    const number = value === "" ? undefined : Number(value);
    onChange({
      ...field,
      validation: {
        ...field.validation,
        [key]: number,
      },
    });
  }

  /** Changes the field type and resets or preserves only compatible settings. */
  function updateType(type: RegistrationFieldType) {
    const isChoice = isChoiceType(type);
    let options: string[] = [];
    if (isChoice) {
      options = field.options.length ? field.options : ["Option 1", "Option 2"];
    }
    let validation: RegistrationField["validation"] = {};
    if (["text", "textarea", "email", "phone"].includes(type)) {
      validation = {
        minLength: field.validation.minLength,
        maxLength: field.validation.maxLength,
      };
    }
    onChange({
      ...field,
      type,
      options,
      validation,
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div className="min-w-0">
          <CardTitle className="truncate">
            {field.label || `Field ${index + 1}`}
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            {isDefault ? "Default attendee field" : typeLabels[field.type]}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Move ${field.label} up`}
            disabled={index === 0}
            onClick={() => onMove(index, index - 1)}
          >
            <ArrowUp aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Move ${field.label} down`}
            disabled={index === total - 1}
            onClick={() => onMove(index, index + 1)}
          >
            <ArrowDown aria-hidden="true" />
          </Button>
          {!isDefault && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${field.label}`}
              onClick={() => onRemove(field.key)}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={labelId} required>
              Field label
            </Label>
            <Input
              id={labelId}
              value={field.label}
              required
              maxLength={100}
              placeholder="e.g. Company name"
              aria-invalid={Boolean(fieldErrors.label)}
              aria-describedby={fieldErrors.label ? labelErrorId : undefined}
              onChange={(event) =>
                onChange({ ...field, label: event.currentTarget.value })
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`registration-field-${field.key}-type`} required>
              Field type
            </Label>
            <DropdownMenuPicker
              value={field.type}
              disabled={isDefault}
              onValueChange={(value) => {
                const nextType = registrationFieldTypes.find(
                  (type) => type === value,
                );
                if (nextType) updateType(nextType);
              }}
            >
              <DropdownMenuPickerTrigger
                id={`registration-field-${field.key}-type`}
                className="w-full"
              >
                <DropdownMenuPickerValue />
              </DropdownMenuPickerTrigger>
              <DropdownMenuPickerContent>
                {registrationFieldTypes.map((type) => (
                  <DropdownMenuPickerItem key={type} value={type}>
                    {typeLabels[type]}
                  </DropdownMenuPickerItem>
                ))}
              </DropdownMenuPickerContent>
            </DropdownMenuPicker>
          </div>
        </div>
        {fieldErrors.label && (
          <p
            id={labelErrorId}
            role="alert"
            className="text-sm text-destructive"
          >
            {fieldErrors.label}
          </p>
        )}
        {fieldErrors.validation && (
          <p
            id={validationErrorId}
            role="alert"
            className="text-sm text-destructive"
          >
            {fieldErrors.validation}
          </p>
        )}
        <div className="flex items-start gap-2">
          <Checkbox
            id={`registration-field-${field.key}-required`}
            checked={field.required}
            disabled={isDefault}
            onCheckedChange={(checked) =>
              onChange({ ...field, required: checked === true })
            }
          />
          <div className="space-y-1">
            <Label htmlFor={`registration-field-${field.key}-required`}>
              Required
            </Label>
            {isDefault && (
              <p className="text-xs text-muted-foreground">
                Name, email and phone stay required for every registration.
              </p>
            )}
          </div>
        </div>
        {isChoiceType(field.type) && (
          <div className="space-y-2">
            <Label htmlFor={`registration-field-${field.key}-options`} required>
              Options (one per line)
            </Label>
            <Textarea
              id={`registration-field-${field.key}-options`}
              rows={4}
              required
              value={field.options.join("\n")}
              placeholder={"Option 1\nOption 2\nOption 3"}
              aria-invalid={Boolean(fieldErrors.options)}
              aria-describedby={
                fieldErrors.options
                  ? `${labelId}-options-hint ${optionsErrorId}`
                  : `${labelId}-options-hint`
              }
              onChange={(event) =>
                onChange({
                  ...field,
                  options: event.currentTarget.value
                    .split("\n")
                    .map((option) => option.trim())
                    .filter(Boolean),
                })
              }
            />
            <p
              id={`${labelId}-options-hint`}
              className="text-xs text-muted-foreground"
            >
              Add up to 20 unique options.
            </p>
            {fieldErrors.options && (
              <p
                id={optionsErrorId}
                role="alert"
                className="text-sm text-destructive"
              >
                {fieldErrors.options}
              </p>
            )}
          </div>
        )}
        {field.type === "number" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`registration-field-${field.key}-min`}>
                Minimum value
              </Label>
              <Input
                id={`registration-field-${field.key}-min`}
                type="number"
                value={field.validation.min ?? ""}
                placeholder="e.g. 1"
                aria-invalid={Boolean(fieldErrors["validation.min"])}
                aria-describedby={
                  (fieldErrors["validation.min"] && minErrorId) ||
                  (fieldErrors.validation && validationErrorId) ||
                  undefined
                }
                onChange={(event) =>
                  updateValidation("min", event.currentTarget.value)
                }
              />
              {fieldErrors["validation.min"] && (
                <p
                  id={minErrorId}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {fieldErrors["validation.min"]}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor={`registration-field-${field.key}-max`}>
                Maximum value
              </Label>
              <Input
                id={`registration-field-${field.key}-max`}
                type="number"
                value={field.validation.max ?? ""}
                placeholder="e.g. 100"
                aria-invalid={Boolean(fieldErrors["validation.max"])}
                aria-describedby={
                  (fieldErrors["validation.max"] && maxErrorId) ||
                  (fieldErrors.validation && validationErrorId) ||
                  undefined
                }
                onChange={(event) =>
                  updateValidation("max", event.currentTarget.value)
                }
              />
              {fieldErrors["validation.max"] && (
                <p
                  id={maxErrorId}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {fieldErrors["validation.max"]}
                </p>
              )}
            </div>
          </div>
        )}
        {field.type === "file" && (
          <p className="text-sm text-muted-foreground">
            PDF, JPG, PNG or WebP. Maximum 5 MB total per registration.
          </p>
        )}
        {["text", "textarea", "email", "phone"].includes(field.type) && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`registration-field-${field.key}-min-length`}>
                Minimum length
              </Label>
              <Input
                id={`registration-field-${field.key}-min-length`}
                type="number"
                min={0}
                max={5000}
                step={1}
                value={field.validation.minLength ?? ""}
                placeholder="e.g. 2"
                aria-invalid={Boolean(fieldErrors["validation.minLength"])}
                aria-describedby={
                  (fieldErrors["validation.minLength"] && minLengthErrorId) ||
                  (fieldErrors.validation && validationErrorId) ||
                  undefined
                }
                onChange={(event) =>
                  updateValidation("minLength", event.currentTarget.value)
                }
              />
              {fieldErrors["validation.minLength"] && (
                <p
                  id={minLengthErrorId}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {fieldErrors["validation.minLength"]}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor={`registration-field-${field.key}-max-length`}>
                Maximum length
              </Label>
              <Input
                id={`registration-field-${field.key}-max-length`}
                type="number"
                min={1}
                max={5000}
                step={1}
                value={field.validation.maxLength ?? ""}
                placeholder="e.g. 120"
                aria-invalid={Boolean(fieldErrors["validation.maxLength"])}
                aria-describedby={
                  (fieldErrors["validation.maxLength"] && maxLengthErrorId) ||
                  (fieldErrors.validation && validationErrorId) ||
                  undefined
                }
                onChange={(event) =>
                  updateValidation("maxLength", event.currentTarget.value)
                }
              />
              {fieldErrors["validation.maxLength"] && (
                <p
                  id={maxLengthErrorId}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {fieldErrors["validation.maxLength"]}
                </p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

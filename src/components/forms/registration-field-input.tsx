"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { CalendarDatePicker } from "@/components/forms/calendar-date-picker";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerItem,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { parseDisplayDateToIso } from "@/lib/utils";
import {
  registrationFileMimeTypes,
  type RegistrationField,
} from "@/lib/validations/registration-form";

type Props = {
  field: RegistrationField;
  error?: string;
  onClearError?: () => void;
};

type ChoiceFieldProps = {
  field: RegistrationField;
  fieldLabel: ReactNode;
  inputId: string;
  errorId: string;
  error?: string;
  onClearError?: () => void;
};

/** Renders radio options as one labeled field group. */
function RadioFieldInput({
  field,
  fieldLabel,
  inputId,
  errorId,
  error,
  onClearError,
}: Readonly<ChoiceFieldProps>) {
  return (
    <fieldset
      className="min-w-0 space-y-2.5"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className="mb-2 text-sm leading-snug font-medium">
        {fieldLabel}
      </legend>
      <RadioGroup
        name={field.key}
        required={field.required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="gap-2.5"
        onValueChange={() => onClearError?.()}
      >
        {field.options.map((option, index) => {
          const optionId = `${inputId}-${index}`;
          return (
            <div key={option} className="flex items-start gap-2.5">
              <RadioGroupItem
                id={optionId}
                value={option}
                aria-label={option}
                className="mt-0.5 shrink-0"
              />
              <Label
                htmlFor={optionId}
                className="cursor-pointer leading-snug font-normal"
              >
                {option}
              </Label>
            </div>
          );
        })}
      </RadioGroup>
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/** Renders checkbox options and forwards each checked-state change. */
function CheckboxFieldInput({
  field,
  fieldLabel,
  inputId,
  errorId,
  error,
  selectedOptions,
  onOptionChange,
}: Readonly<
  ChoiceFieldProps & {
    selectedOptions: string[];
    onOptionChange: (option: string, checked: boolean) => void;
  }
>) {
  return (
    <fieldset
      className="min-w-0 space-y-2.5"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className="mb-2 text-sm leading-snug font-medium">
        {fieldLabel}
      </legend>
      <div className="space-y-2.5">
        {field.options.map((option, index) => {
          const optionId = `${inputId}-${index}`;
          return (
            <div key={option} className="flex items-start gap-2.5">
              <Checkbox
                id={optionId}
                name={field.key}
                value={option}
                checked={selectedOptions.includes(option)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                className="mt-0.5 shrink-0"
                onCheckedChange={(checked) =>
                  onOptionChange(option, checked === true)
                }
              />
              <Label
                htmlFor={optionId}
                className="cursor-pointer leading-snug font-normal"
              >
                {option}
              </Label>
            </div>
          );
        })}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}

type CommonFieldControlProps = {
  id: string;
  name: string;
  required: boolean;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
};

/** Renders textarea, select, and scalar input controls for a field. */
function StandardFieldControl({
  field,
  inputId,
  error,
  errorId,
  commonProps,
  onClearError,
}: Readonly<{
  field: RegistrationField;
  inputId: string;
  error?: string;
  errorId: string;
  commonProps: CommonFieldControlProps;
  onClearError?: () => void;
}>) {
  if (field.type === "textarea") {
    return (
      <Textarea
        {...commonProps}
        minLength={field.validation.minLength}
        maxLength={field.validation.maxLength}
        rows={4}
        placeholder={`Enter ${field.label.toLowerCase()}`}
        onChange={() => onClearError?.()}
      />
    );
  }
  if (field.type === "select") {
    return (
      <DropdownMenuPicker
        name={field.key}
        required={field.required}
        onValueChange={() => onClearError?.()}
      >
        <DropdownMenuPickerTrigger
          id={inputId}
          className="h-9 w-full"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        >
          <DropdownMenuPickerValue placeholder="Choose an option" />
        </DropdownMenuPickerTrigger>
        <DropdownMenuPickerContent>
          {field.options.map((option) => (
            <DropdownMenuPickerItem key={option} value={option}>
              {option}
            </DropdownMenuPickerItem>
          ))}
        </DropdownMenuPickerContent>
      </DropdownMenuPicker>
    );
  }

  let inputType: React.HTMLInputTypeAttribute = field.type;
  if (field.type === "phone") inputType = "tel";
  else if (field.type === "number") inputType = "number";
  else if (field.type === "date") inputType = "date";

  let placeholder: string | undefined;
  if (field.type === "email") placeholder = "you@example.com";
  else if (field.type === "phone") placeholder = "+91 98765 43210";
  else if (field.type === "number") placeholder = "0";
  else if (field.type === "text") {
    placeholder = `Enter ${field.label.toLowerCase()}`;
  }

  return (
    <Input
      {...commonProps}
      type={inputType}
      className="h-9"
      min={field.type === "number" ? field.validation.min : undefined}
      max={field.type === "number" ? field.validation.max : undefined}
      step={field.type === "number" ? "any" : undefined}
      minLength={field.validation.minLength}
      maxLength={field.validation.maxLength}
      pattern={
        field.type === "phone" ? String.raw`\+?\d[\d\s()\-]{6,23}` : undefined
      }
      placeholder={placeholder}
      onChange={() => onClearError?.()}
    />
  );
}

/** Renders the registration field input component. */
export function RegistrationFieldInput({
  field,
  error,
  onClearError,
}: Readonly<Props>) {
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [dateValue, setDateValue] = useState("");
  const inputId = `registration-${field.key}`;
  const errorId = `${inputId}-error`;

  /** Updates the checked option record using the supplied values. */
  function updateCheckedOption(option: string, checked: boolean) {
    setSelectedOptions((current) =>
      checked
        ? [...current, option]
        : current.filter((value) => value !== option),
    );
    onClearError?.();
  }

  const commonProps = {
    id: inputId,
    name: field.key,
    required: field.required,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? errorId : undefined,
  };
  const fieldLabel = (
    <>
      {field.label}
      {field.required && (
        <span aria-hidden="true" className="ml-1 text-destructive">
          *
        </span>
      )}
    </>
  );

  if (field.type === "radio") {
    return (
      <RadioFieldInput
        field={field}
        fieldLabel={fieldLabel}
        inputId={inputId}
        errorId={errorId}
        error={error}
        onClearError={onClearError}
      />
    );
  }

  if (field.type === "checkbox") {
    return (
      <CheckboxFieldInput
        field={field}
        fieldLabel={fieldLabel}
        inputId={inputId}
        errorId={errorId}
        error={error}
        selectedOptions={selectedOptions}
        onOptionChange={updateCheckedOption}
      />
    );
  }

  if (field.type === "file") {
    return (
      <div className="min-w-0 space-y-1.5">
        <Label htmlFor={inputId}>{fieldLabel}</Label>
        <Input
          {...commonProps}
          type="file"
          className="h-9"
          accept={registrationFileMimeTypes.join(",")}
          onChange={() => onClearError?.()}
        />
        <p className="text-xs text-muted-foreground">
          PDF, JPG, PNG or WebP · 5 MB total across all uploads
        </p>
        {error && (
          <p id={errorId} role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  if (field.type === "date") {
    return (
      <div className="min-w-0 space-y-1.5">
        <Label htmlFor={inputId}>{fieldLabel}</Label>
        <CalendarDatePicker
          id={inputId}
          value={dateValue}
          onValueChange={(value) => {
            setDateValue(value);
            onClearError?.();
          }}
          required={field.required}
          ariaInvalid={Boolean(error)}
          ariaDescribedBy={error ? errorId : undefined}
        />
        <input
          type="hidden"
          name={field.key}
          value={parseDisplayDateToIso(dateValue) ?? ""}
        />
        {error && (
          <p id={errorId} role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={inputId}>{fieldLabel}</Label>
      <StandardFieldControl
        field={field}
        inputId={inputId}
        error={error}
        errorId={errorId}
        commonProps={commonProps}
        onClearError={onClearError}
      />
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

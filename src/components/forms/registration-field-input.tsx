"use client";

import { useState } from "react";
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
import {
  registrationFileMimeTypes,
  type RegistrationField,
} from "@/lib/validations/registration-form";

type Props = {
  field: RegistrationField;
  error?: string;
};

/** Renders the registration field input component. */
export function RegistrationFieldInput({ field, error }: Props) {
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const inputId = `registration-${field.key}`;
  const errorId = `${inputId}-error`;

  /** Updates the checked option record using the supplied values. */
  function updateCheckedOption(option: string, checked: boolean) {
    setSelectedOptions((current) =>
      checked
        ? [...current, option]
        : current.filter((value) => value !== option),
    );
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
      <fieldset
        className="min-w-0 space-y-2"
        aria-describedby={error ? errorId : undefined}
      >
        <legend className="text-sm font-medium">{fieldLabel}</legend>
        <RadioGroup
          name={field.key}
          required={field.required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="gap-2"
        >
          {field.options.map((option, index) => {
            const optionId = `${inputId}-${index}`;
            return (
              <div key={option} className="flex items-center gap-2">
                <RadioGroupItem
                  id={optionId}
                  value={option}
                  aria-label={option}
                />
                <Label htmlFor={optionId}>{option}</Label>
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

  if (field.type === "checkbox") {
    return (
      <fieldset
        className="min-w-0 space-y-2"
        aria-describedby={error ? errorId : undefined}
      >
        <legend className="text-sm font-medium">{fieldLabel}</legend>
        <div className="space-y-2">
          {field.options.map((option, index) => {
            const optionId = `${inputId}-${index}`;
            return (
              <div key={option} className="flex items-center gap-2">
                <Checkbox
                  id={optionId}
                  name={field.key}
                  value={option}
                  checked={selectedOptions.includes(option)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? errorId : undefined}
                  onCheckedChange={(checked) =>
                    updateCheckedOption(option, checked === true)
                  }
                />
                <Label htmlFor={optionId}>{option}</Label>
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

  if (field.type === "file") {
    return (
      <div className="space-y-2">
        <Label htmlFor={inputId}>{fieldLabel}</Label>
        <Input
          {...commonProps}
          type="file"
          accept={registrationFileMimeTypes.join(",")}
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

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>{fieldLabel}</Label>
      {field.type === "textarea" ? (
        <Textarea
          {...commonProps}
          minLength={field.validation.minLength}
          maxLength={field.validation.maxLength}
          rows={4}
        />
      ) : field.type === "select" ? (
        <DropdownMenuPicker name={field.key} required={field.required}>
          <DropdownMenuPickerTrigger
            id={inputId}
            className="w-full"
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
      ) : (
        <Input
          {...commonProps}
          type={
            field.type === "phone"
              ? "tel"
              : field.type === "number"
                ? "number"
                : field.type === "date"
                  ? "date"
                  : field.type
          }
          min={field.type === "number" ? field.validation.min : undefined}
          max={field.type === "number" ? field.validation.max : undefined}
          step={field.type === "number" ? "any" : undefined}
          minLength={field.validation.minLength}
          maxLength={field.validation.maxLength}
          pattern={
            field.type === "phone" ? "\\+?[0-9][0-9\\s()\\-]{6,23}" : undefined
          }
        />
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

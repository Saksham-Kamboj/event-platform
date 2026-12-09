"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RegistrationFieldCard } from "@/components/forms/registration-field-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerItem,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
} from "@/components/ui/dropdown-menu";
import { saveRegistrationForm } from "@/server/actions/registration-forms";
import {
  registrationFieldTypes,
  registrationFieldsSchema,
  type RegistrationField,
  type RegistrationFieldType,
} from "@/lib/validations/registration-form";

type Props = {
  eventId: string;
  initialFields: RegistrationField[];
};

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

export function RegistrationFormBuilder({ eventId, initialFields }: Props) {
  const router = useRouter();
  const [fields, setFields] = useState(initialFields);
  const [selectedType, setSelectedType] =
    useState<RegistrationFieldType>("text");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  function updateFields(nextFields: RegistrationField[]) {
    setFields(nextFields);
    setErrors({});
    setSaveError("");
  }

  function updateField(updatedField: RegistrationField) {
    updateFields(
      fields.map((field) =>
        field.key === updatedField.key ? updatedField : field,
      ),
    );
  }

  function moveField(from: number, to: number) {
    if (to < 0 || to >= fields.length) return;
    const nextFields = [...fields];
    const [field] = nextFields.splice(from, 1);
    nextFields.splice(to, 0, field);
    updateFields(nextFields);
  }

  function addField() {
    if (fields.length >= 30) return;
    const type = selectedType;
    const options = ["select", "radio", "checkbox"].includes(type)
      ? ["Option 1", "Option 2"]
      : [];
    updateFields([
      ...fields,
      {
        key: `custom_${crypto.randomUUID().replace(/-/g, "")}`,
        label: "New question",
        type,
        required: false,
        options,
        validation: {},
        order: fields.length,
      },
    ]);
  }

  function removeField(key: string) {
    updateFields(fields.filter((field) => field.key !== key));
  }

  async function save() {
    setSaveError("");
    const parsed = registrationFieldsSchema.safeParse(
      fields.map((field, order) => ({ ...field, order })),
    );
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".") || "form";
        if (!fieldErrors[path]) fieldErrors[path] = issue.message;
      }
      setErrors(fieldErrors);
      toast.error("Please fix the highlighted form fields.");
      return;
    }

    setSaving(true);
    try {
      const result = await saveRegistrationForm(eventId, parsed.data);
      if (!result.ok) {
        setSaveError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success("Registration form saved");
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not save the form.";
      setSaveError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Attendee fields</CardTitle>
          <p className="text-sm text-muted-foreground">
            Name, email and phone are required. Add custom questions for your
            attendees.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <DropdownMenuPicker
              value={selectedType}
              onValueChange={(value) => {
                const nextType = registrationFieldTypes.find(
                  (type) => type === value,
                );
                if (nextType) setSelectedType(nextType);
              }}
            >
              <DropdownMenuPickerTrigger
                className="w-full"
                aria-label="New field type"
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
            <Button
              type="button"
              onClick={addField}
              disabled={fields.length >= 30}
            >
              Add field
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Custom fields can be optional, reordered and removed. Up to 30
            fields are supported. File uploads accept PDF, JPG, PNG or WebP with
            a 5 MB total limit per registration.
          </p>
        </CardContent>
      </Card>

      {errors.form && (
        <Alert variant="destructive">
          <AlertDescription>{errors.form}</AlertDescription>
        </Alert>
      )}
      {fields.map((field, index) => (
        <RegistrationFieldCard
          key={field.key}
          field={field}
          index={index}
          total={fields.length}
          error={
            errors[`${index}.label`] ??
            errors[`${index}.options`] ??
            errors[`${index}.validation.min`] ??
            errors[`${index}.validation.max`] ??
            errors[`${index}.validation.minLength`] ??
            errors[`${index}.validation.maxLength`] ??
            errors[`${index}.validation`]
          }
          onChange={updateField}
          onMove={moveField}
          onRemove={removeField}
        />
      ))}
      {saveError && (
        <Alert variant="destructive">
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      )}
      <div className="flex justify-end">
        <Button type="button" loading={saving} onClick={save}>
          Save registration form
        </Button>
      </div>
    </div>
  );
}

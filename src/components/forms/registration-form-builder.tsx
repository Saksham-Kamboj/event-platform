"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useEventSetupProgress } from "@/components/dashboard/event-setup-progress-provider";
import { RegistrationFieldCard } from "@/components/forms/registration-field-card";
import { EventStepHeader } from "@/components/dashboard/event-step-header";
import { EventSetupFooter } from "@/components/forms/event-setup-flow";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { collectFieldErrors } from "@/lib/validations/errors";

type Props = {
  eventId: string;
  initialFields: RegistrationField[];
  backHref: string;
  backLabel: string;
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

/** Renders the registration form builder component. */
export function RegistrationFormBuilder({
  eventId,
  initialFields,
  backHref,
  backLabel,
}: Readonly<Props>) {
  const setupProgress = useEventSetupProgress();
  const [fields, setFields] = useState(initialFields);
  const [selectedType, setSelectedType] =
    useState<RegistrationFieldType>("text");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  /** Updates the fields record using the supplied values. */
  function updateFields(nextFields: RegistrationField[]) {
    setFields(nextFields);
    setErrors({});
    setSaveError("");
  }

  /** Updates the field record using the supplied values. */
  function updateField(updatedField: RegistrationField) {
    updateFields(
      fields.map((field) =>
        field.key === updatedField.key ? updatedField : field,
      ),
    );
  }

  /** Handles field. */
  function moveField(from: number, to: number) {
    if (to < 0 || to >= fields.length) return;
    const nextFields = [...fields];
    const [field] = nextFields.splice(from, 1);
    nextFields.splice(to, 0, field);
    updateFields(nextFields);
  }

  /** Adds a registration field using the currently selected field type. */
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
    setAddDialogOpen(false);
  }

  /** Removes the field item from the current collection. */
  function removeField(key: string) {
    updateFields(fields.filter((field) => field.key !== key));
  }

  /** Validates and saves the save data. */
  async function save() {
    setSaveError("");
    const parsed = registrationFieldsSchema.safeParse(
      fields.map((field, order) => ({ ...field, order })),
    );
    if (!parsed.success) {
      setErrors(
        collectFieldErrors(parsed.error.issues, {
          fullPath: true,
          fallbackKey: "form",
        }),
      );
      toast.error("Please fix the highlighted form fields.");
      return;
    }

    setSaving(true);
    try {
      const result = await saveRegistrationForm(eventId, parsed.data);
      if (!result.ok) {
        setSaveError(result.error);
        if ("fieldErrors" in result && result.fieldErrors) {
          setErrors(result.fieldErrors);
        }
        toast.error(result.error);
        return;
      }
      setupProgress?.completeStep("form");
      toast.success("Registration form saved");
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
    <div className="space-y-4">
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <EventStepHeader
          backHref={backHref}
          backLabel={backLabel}
          title="Registration form"
          description="Define the information you want to collect from attendees."
          actions={
            <DialogTrigger asChild>
              <Button type="button" disabled={fields.length >= 30}>
                Add attendee field
              </Button>
            </DialogTrigger>
          }
        />
        <Card>
          <CardHeader>
            <CardTitle>Attendee fields</CardTitle>
            <p className="text-sm text-muted-foreground">
              Name, email and phone are required. Add custom questions for your
              attendees.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add attendee field</DialogTitle>
                <DialogDescription>
                  Choose a field type. You can configure its label and options
                  after adding it.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <span className="text-sm font-medium">Field type</span>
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
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="button" onClick={addField}>
                  Add field
                </Button>
              </DialogFooter>
            </DialogContent>
            <p className="text-xs text-muted-foreground">
              Custom fields can be optional, reordered and removed. Up to 30
              fields are supported. File uploads accept PDF, JPG, PNG or WebP
              with a 5 MB total limit per registration.
            </p>
          </CardContent>
        </Card>
      </Dialog>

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
          fieldErrors={Object.fromEntries(
            Object.entries(errors)
              .filter(([path]) => path.startsWith(`${index}.`))
              .map(([path, message]) => [
                path.slice(String(index).length + 1),
                message,
              ]),
          )}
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
      <EventSetupFooter
        eventId={eventId}
        currentStep="form"
        actions={
          <Button type="button" loading={saving} onClick={save}>
            Save registration form
          </Button>
        }
      />
    </div>
  );
}

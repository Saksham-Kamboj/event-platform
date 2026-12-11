"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerItem,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
} from "@/components/ui/dropdown-menu";
import { RegistrationFieldInput } from "@/components/forms/registration-field-input";
import { registerParticipant } from "@/server/actions/registrations";
import {
  createRegistrationSchema,
  getRegistrationFormValues,
  type RegistrationField,
} from "@/lib/validations/registration-form";
import { collectFieldErrors } from "@/lib/validations/errors";

type Ticket = {
  id: string;
  name: string;
  description: string;
  remaining: number;
};
type Props = {
  slug: string;
  tickets: Ticket[];
  fields: RegistrationField[];
  preview?: boolean;
};

/** Renders the registration form component. */
export function RegistrationForm({
  slug,
  tickets,
  fields,
  preview = false,
}: Readonly<Props>) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /** Clears the error for a single registration field once its value changes. */
  function clearFieldError(key: string) {
    setError("");
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  /** Validates the registration submission and submits without resetting form inputs on error. */
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const parsed = createRegistrationSchema(fields).safeParse(
      getRegistrationFormValues(formData, fields),
    );
    if (!parsed.success) {
      setFieldErrors(collectFieldErrors(parsed.error.issues));
      return;
    }

    setFieldErrors({});
    setError("");
    if (preview) {
      toast.info("Preview mode: form validated without submitting.");
      return;
    }
    startTransition(async () => {
      const result = await registerParticipant(slug, { error: "" }, formData);
      if (result?.error) {
        setError(result.error);
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {fields.map((field) => (
        <RegistrationFieldInput
          key={field.key}
          field={field}
          error={fieldErrors[field.key]}
          onClearError={() => clearFieldError(field.key)}
        />
      ))}
      <div className="space-y-1.5">
        <Label htmlFor="ticket-category" required>
          Ticket category
        </Label>
        <DropdownMenuPicker
          name="ticketCategoryId"
          required
          defaultValue={tickets[0]?.id}
          onValueChange={() => clearFieldError("ticketCategoryId")}
        >
          <DropdownMenuPickerTrigger
            id="ticket-category"
            className="h-9 w-full"
            aria-invalid={Boolean(fieldErrors.ticketCategoryId)}
            aria-describedby={
              fieldErrors.ticketCategoryId ? "ticket-category-error" : undefined
            }
          >
            <DropdownMenuPickerValue placeholder="Choose a ticket" />
          </DropdownMenuPickerTrigger>
          <DropdownMenuPickerContent>
            {tickets.map((ticket) => (
              <DropdownMenuPickerItem
                key={ticket.id}
                value={ticket.id}
                label={ticket.name}
              >
                <span className="flex flex-col">
                  <span>{ticket.name}</span>
                  {ticket.description && (
                    <span className="text-xs text-muted-foreground">
                      {ticket.description}
                    </span>
                  )}
                </span>
                <span className="ml-auto shrink-0 pl-3 text-xs whitespace-nowrap text-muted-foreground">
                  {ticket.remaining} left
                </span>
              </DropdownMenuPickerItem>
            ))}
          </DropdownMenuPickerContent>
        </DropdownMenuPicker>
        {fieldErrors.ticketCategoryId && (
          <p
            id="ticket-category-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {fieldErrors.ticketCategoryId}
          </p>
        )}
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2 pt-2">
        <Button
          type="submit"
          className="h-10 w-full"
          disabled={tickets.length === 0}
          loading={pending}
        >
          {pending ? "Registering…" : "Complete registration"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Free registration · No payment required
        </p>
      </div>
    </form>
  );
}

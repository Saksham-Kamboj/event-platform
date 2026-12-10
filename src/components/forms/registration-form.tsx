"use client";

import { useActionState, useState, type SubmitEvent } from "react";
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
  const action = registerParticipant.bind(null, slug);
  const [state, formAction, pending] = useActionState(action, { error: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /** Validates the before submit input against its declared constraints. */
  function validateBeforeSubmit(event: SubmitEvent<HTMLFormElement>) {
    if (preview) {
      event.preventDefault();
      return;
    }
    const formData = new FormData(event.currentTarget);
    const parsed = createRegistrationSchema(fields).safeParse(
      getRegistrationFormValues(formData, fields),
    );
    if (parsed.success) {
      setFieldErrors({});
      return;
    }

    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !nextErrors[key]) nextErrors[key] = issue.message;
    }
    setFieldErrors(nextErrors);
  }

  return (
    <form
      action={formAction}
      onSubmit={validateBeforeSubmit}
      className="space-y-4"
    >
      {fields.map((field) => (
        <RegistrationFieldInput
          key={field.key}
          field={field}
          error={fieldErrors[field.key]}
        />
      ))}
      <div className="space-y-1.5">
        <Label htmlFor="ticket-category">Ticket category</Label>
        <DropdownMenuPicker
          name="ticketCategoryId"
          required
          defaultValue={tickets[0]?.id}
        >
          <DropdownMenuPickerTrigger
            id="ticket-category"
            className="h-9 w-full"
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
                <span className="ml-auto pl-3 text-xs text-muted-foreground">
                  {ticket.remaining} left
                </span>
              </DropdownMenuPickerItem>
            ))}
          </DropdownMenuPickerContent>
        </DropdownMenuPicker>
      </div>
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2 pt-2">
        <Button
          type="submit"
          className="h-10 w-full"
          disabled={preview || tickets.length === 0}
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

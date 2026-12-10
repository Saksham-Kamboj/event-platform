"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import Link from "next/link";
import { resetPassword } from "@/server/actions/password-reset";
import { routes } from "@/lib/routes";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** Renders the reset password form component. */
export function ResetPasswordForm({ token }: Readonly<{ token: string }>) {
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [pending, startTransition] = useTransition();

  /** Handles submit. */
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("token", token);
    setError("");
    startTransition(async () => {
      const result = await resetPassword(form);
      if (result.ok) setComplete(true);
      else setError(result.error);
    });
  }

  if (complete) {
    return (
      <div className="grid gap-3 text-center">
        <Alert aria-live="polite">
          <AlertDescription>
            Your password has been reset. Sign in with your new password.
          </AlertDescription>
        </Alert>
        <Link className="font-medium text-primary" href={routes.auth.login}>
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="w-full">
      <FieldGroup className="gap-2">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Choose a new password</h1>
          <p className="text-balance text-muted-foreground">
            Use at least 8 characters for your new password.
          </p>
        </div>
        {!token && (
          <Alert variant="destructive">
            <AlertDescription>
              This reset link is invalid. Request a new one.
            </AlertDescription>
          </Alert>
        )}
        <Field>
          <FieldLabel htmlFor="new-password" required>
            New password
          </FieldLabel>
          <Input
            id="new-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="confirm-password" required>
            Confirm password
          </FieldLabel>
          <Input
            id="confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={pending}
          disabled={!token}
        >
          {pending ? "Updating…" : "Update password"}
        </Button>
        <FieldDescription className="text-center">
          <Link className="font-medium text-primary" href={routes.auth.login}>
            Back to sign in
          </Link>
        </FieldDescription>
      </FieldGroup>
    </form>
  );
}

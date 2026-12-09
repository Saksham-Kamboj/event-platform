"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/server/actions/password-reset";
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

export function ForgotPasswordForm() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setMessage("");
    setError("");
    startTransition(async () => {
      const result = await requestPasswordReset(form);
      if (result.ok) setMessage(result.message);
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} className="w-full">
      <FieldGroup className="gap-2">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Reset your password</h1>
          <p className="text-balance text-muted-foreground">
            Enter the email for your Gatherly account.
          </p>
        </div>
        {message && (
          <Alert aria-live="polite">
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}
        <Field>
          <FieldLabel htmlFor="reset-email">Work email</FieldLabel>
          <Input
            id="reset-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            required
          />
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {pending ? "Sending…" : "Send reset link"}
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

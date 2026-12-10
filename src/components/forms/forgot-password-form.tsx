"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { requestPasswordReset } from "@/server/actions/password-reset";
import { routes } from "@/lib/routes";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** Renders the forgot password form component. */
export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  /** Handles submit. */
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const emailValue = form.get("email");
    setEmail(typeof emailValue === "string" ? emailValue : "");
    setSent(false);
    setError("");
    startTransition(async () => {
      const result = await requestPasswordReset(form);
      if (result.ok) setSent(true);
      else setError(result.error);
    });
  }

  if (sent) {
    return (
      <div className="grid gap-4 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-md bg-emerald-100 text-emerald-700">
          <MailCheck aria-hidden="true" className="size-6" />
        </div>
        <div className="grid gap-1.5">
          <h1 className="text-2xl font-bold">Check your inbox</h1>
          <p className="text-sm text-muted-foreground">
            If a Gatherly account uses{" "}
            <span className="font-medium text-foreground">{email}</span>, a
            password reset link is on its way.
          </p>
        </div>
        <div className="rounded-md border bg-muted/50 p-3 text-left text-sm text-muted-foreground">
          The link expires in 30 minutes. If it does not arrive soon, check your
          spam folder.
        </div>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => {
            setSent(false);
            setEmail("");
          }}
        >
          Try another email
        </Button>
        <FieldDescription className="text-center">
          <Link className="font-medium text-primary" href={routes.auth.login}>
            Back to sign in
          </Link>
        </FieldDescription>
      </div>
    );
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
        <Field>
          <FieldLabel htmlFor="reset-email" required>
            Work email
          </FieldLabel>
          <Input
            id="reset-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => setEmail(event.currentTarget.value)}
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

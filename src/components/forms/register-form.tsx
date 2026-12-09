"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerOrganization } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");

    startTransition(async () => {
      try {
        const result = await registerOrganization(Object.fromEntries(form));
        if (!result.ok) {
          setError(result.error);
          return;
        }

        router.push("/login?created=1");
      } catch {
        setError("Unable to create your account right now. Please try again.");
      }
    });
  }
  return (
    <form onSubmit={submit} className="w-full">
      <FieldGroup className="gap-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-2xl font-bold">Create your organization</h1>
          <p className="text-balance text-muted-foreground">
            Set up your workspace and start creating events.
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="organization-name">Organization name</FieldLabel>
          <Input
            id="organization-name"
            name="organizationName"
            autoComplete="organization"
            required
            minLength={2}
            placeholder="Acme Events"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="organization-email">Work email</FieldLabel>
          <Input
            id="organization-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@company.com"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="organization-phone">Phone</FieldLabel>
          <Input
            id="organization-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            minLength={7}
            maxLength={20}
            placeholder="+91 98765 43210"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="organization-logo">
            Organization logo URL (optional)
          </FieldLabel>
          <Input
            id="organization-logo"
            name="logoUrl"
            type="url"
            placeholder="https://example.com/logo.png"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="organization-password">Password</FieldLabel>
          <Input
            id="organization-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            placeholder="8 to 72 characters"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="organization-description">
            Description{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </FieldLabel>
          <Textarea
            id="organization-description"
            name="description"
            rows={2}
            placeholder="Tell attendees about your organization"
          />
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <Field>
          <Button type="submit" loading={pending} className="w-full">
            {pending ? "Creating account…" : "Create organization"}
          </Button>
        </Field>
        <FieldDescription className="text-center">
          Already registered?{" "}
          <Link className="font-medium text-primary" href="/login">
            Sign in
          </Link>
        </FieldDescription>
      </FieldGroup>
    </form>
  );
}

"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { registerOrganization } from "@/server/actions/auth";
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
import { Textarea } from "@/components/ui/textarea";
import { registerSchema } from "@/lib/validations/auth";
import { collectFieldErrors } from "@/lib/validations/errors";

/** Renders the register form component. */
export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  /** Handles submit. */
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setFieldErrors({});

    const parsed = registerSchema.safeParse(Object.fromEntries(form.entries()));
    if (!parsed.success) {
      setFieldErrors(collectFieldErrors(parsed.error.issues));
      toast.error("Please review the highlighted fields.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await registerOrganization(form);
        if (!result.ok) {
          setError(result.error);
          if ("fieldErrors" in result && result.fieldErrors) {
            setFieldErrors(result.fieldErrors);
          }
          toast.error(result.error);
          return;
        }

        router.push(routes.auth.loginCreated);
      } catch {
        const message =
          "Unable to create your account right now. Please try again.";
        setError(message);
        toast.error(message);
      }
    });
  }
  return (
    <form
      onSubmit={submit}
      noValidate
      onChange={() => {
        setError("");
        setFieldErrors({});
      }}
      className="w-full"
    >
      <FieldGroup className="gap-2">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-2xl font-bold">Create your organization</h1>
          <p className="text-balance text-muted-foreground">
            Set up your workspace and start creating events.
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="organization-name" required>
            Organization name
          </FieldLabel>
          <Input
            id="organization-name"
            name="organizationName"
            autoComplete="organization"
            required
            minLength={2}
            aria-invalid={Boolean(fieldErrors.organizationName)}
            aria-describedby={
              fieldErrors.organizationName
                ? "organization-name-error"
                : undefined
            }
            placeholder="Acme Events"
          />
          {fieldErrors.organizationName && (
            <FieldError id="organization-name-error">
              {fieldErrors.organizationName}
            </FieldError>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="organization-email" required>
            Work email
          </FieldLabel>
          <Input
            id="organization-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "organization-email-error" : undefined
            }
            placeholder="you@company.com"
          />
          {fieldErrors.email && (
            <FieldError id="organization-email-error">
              {fieldErrors.email}
            </FieldError>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="organization-phone" required>
            Phone
          </FieldLabel>
          <Input
            id="organization-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            minLength={7}
            maxLength={20}
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={
              fieldErrors.phone ? "organization-phone-error" : undefined
            }
            placeholder="+91 98765 43210"
          />
          {fieldErrors.phone && (
            <FieldError id="organization-phone-error">
              {fieldErrors.phone}
            </FieldError>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="organization-logo">
            Organization logo{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </FieldLabel>
          <Input
            id="organization-logo"
            name="logoFile"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-invalid={Boolean(fieldErrors.logoFile)}
            aria-describedby={
              fieldErrors.logoFile
                ? "organization-logo-error"
                : "organization-logo-hint"
            }
          />
          <FieldDescription id="organization-logo-hint">
            JPG, PNG or WebP; up to 5 MB. Uploaded to Cloudinary.
          </FieldDescription>
          {fieldErrors.logoFile && (
            <FieldError id="organization-logo-error">
              {fieldErrors.logoFile}
            </FieldError>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="organization-password" required>
            Password
          </FieldLabel>
          <Input
            id="organization-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? "organization-password-error" : undefined
            }
            placeholder="8 to 72 characters"
          />
          {fieldErrors.password && (
            <FieldError id="organization-password-error">
              {fieldErrors.password}
            </FieldError>
          )}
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
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={
              fieldErrors.description
                ? "organization-description-error"
                : undefined
            }
            placeholder="Tell attendees about your organization"
          />
          {fieldErrors.description && (
            <FieldError id="organization-description-error">
              {fieldErrors.description}
            </FieldError>
          )}
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <Field>
          <Button type="submit" loading={pending} className="w-full">
            {pending ? "Creating account…" : "Create organization"}
          </Button>
        </Field>
        <FieldDescription className="text-center">
          Already registered?{" "}
          <Link className="font-medium text-primary" href={routes.auth.login}>
            Sign in
          </Link>
        </FieldDescription>
      </FieldGroup>
    </form>
  );
}

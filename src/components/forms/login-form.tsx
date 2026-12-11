"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { routes } from "@/lib/routes";
import { loginSchema } from "@/lib/validations/auth";
import { collectFieldErrors } from "@/lib/validations/errors";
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

type LoginFormProps = {
  created?: boolean;
  demoAccounts?: { label: string; email: string; password: string }[];
};

/** Renders the login form component. */
export function LoginForm({
  created = false,
  demoAccounts = [],
}: Readonly<LoginFormProps>) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [credentials, setCredentials] = useState({ email: "", password: "" });
  const [pending, startTransition] = useTransition();

  /** Handles submit. */
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const raw = {
      email: typeof form.get("email") === "string" ? form.get("email") : "",
      password:
        typeof form.get("password") === "string" ? form.get("password") : "",
    };
    setError("");
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      setFieldErrors(collectFieldErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});

    startTransition(async () => {
      try {
        const result = await signIn("credentials", {
          email: parsed.data.email,
          password: parsed.data.password,
          redirect: false,
        });
        if (result?.error) {
          setError("Email or password is incorrect");
          return;
        }

        router.push(routes.dashboard.home);
      } catch {
        setError("Unable to sign in right now. Please try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="w-full">
      <FieldGroup className="gap-2">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-2xl font-bold">Welcome back</h1>
          <p className="text-balance text-muted-foreground">
            Sign in to your Gatherly account.
          </p>
        </div>
        {created && (
          <Alert>
            <AlertDescription>
              Your organization is ready. Sign in to continue.
            </AlertDescription>
          </Alert>
        )}
        <Field>
          <FieldLabel htmlFor="login-email" required>
            Work email
          </FieldLabel>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={credentials.email}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "login-email-error" : undefined
            }
            onChange={(event) => {
              const email = event.currentTarget.value;
              setError("");
              setFieldErrors((current) => {
                const next = { ...current };
                delete next.email;
                return next;
              });
              setCredentials((current) => ({
                ...current,
                email,
              }));
            }}
            required
          />
          {fieldErrors.email && (
            <FieldError id="login-email-error">{fieldErrors.email}</FieldError>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="login-password" required>
            Password
          </FieldLabel>
          <Input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={credentials.password}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? "login-password-error" : undefined
            }
            onChange={(event) => {
              const password = event.currentTarget.value;
              setError("");
              setFieldErrors((current) => {
                const next = { ...current };
                delete next.password;
                return next;
              });
              setCredentials((current) => ({
                ...current,
                password,
              }));
            }}
            required
          />
          {fieldErrors.password && (
            <FieldError id="login-password-error">
              {fieldErrors.password}
            </FieldError>
          )}
        </Field>
        <FieldDescription className="text-right">
          <Link
            className="font-medium text-primary"
            href={routes.auth.forgotPassword}
          >
            Forgot password?
          </Link>
        </FieldDescription>
        {error && <FieldError>{error}</FieldError>}
        <Field>
          <Button type="submit" size="lg" className="w-full" loading={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </Field>
        {demoAccounts.length > 0 && (
          <Field className="gap-2">
            <FieldDescription className="text-center">
              Or fill a demo account
            </FieldDescription>
            <div className="grid gap-2 sm:grid-cols-2">
              {demoAccounts.map((account) => (
                <Button
                  key={account.label}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() => {
                    setError("");
                    setFieldErrors({});
                    setCredentials({
                      email: account.email,
                      password: account.password,
                    });
                  }}
                >
                  Use {account.label}
                </Button>
              ))}
            </div>
          </Field>
        )}
        <FieldDescription className="text-center">
          New to Gatherly?{" "}
          <Link
            className="font-medium text-primary"
            href={routes.auth.register}
          >
            Create an account
          </Link>
        </FieldDescription>
      </FieldGroup>
    </form>
  );
}

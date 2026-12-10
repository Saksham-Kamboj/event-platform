"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  const [credentials, setCredentials] = useState({ email: "", password: "" });
  const [pending, startTransition] = useTransition();

  /** Handles submit. */
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");

    startTransition(async () => {
      try {
        const result = await signIn("credentials", {
          email: form.get("email"),
          password: form.get("password"),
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
    <form onSubmit={submit} className="w-full">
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
            onChange={(event) => {
              const email = event.currentTarget.value;
              setCredentials((current) => ({
                ...current,
                email,
              }));
            }}
            required
          />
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
            onChange={(event) => {
              const password = event.currentTarget.value;
              setCredentials((current) => ({
                ...current,
                password,
              }));
            }}
            required
          />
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

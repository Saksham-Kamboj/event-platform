"use client";

import { useState, useTransition, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getRoleHome } from "@/lib/rbac";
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
  adminOnly?: boolean;
};

export function LoginForm({
  created = false,
  adminOnly = false,
}: LoginFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");

    startTransition(async () => {
      try {
        const result = await signIn(
          adminOnly ? "admin-credentials" : "credentials",
          {
            email: form.get("email"),
            password: form.get("password"),
            redirect: false,
          },
        );
        if (result?.error) {
          setError("Email or password is incorrect");
          return;
        }

        router.push(getRoleHome(adminOnly ? "ADMIN" : "ORG"));
      } catch {
        setError("Unable to sign in right now. Please try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="w-full">
      <FieldGroup className="gap-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-2xl font-bold">
            {adminOnly ? "Platform administrator" : "Welcome back"}
          </h1>
          <p className="text-balance text-muted-foreground">
            {adminOnly
              ? "Sign in to manage the Gatherly platform."
              : "Sign in to your Gatherly organizer account."}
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
          <FieldLabel htmlFor="login-email">Work email</FieldLabel>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="login-password">Password</FieldLabel>
          <Input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
          />
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <Field>
          <Button type="submit" size="lg" className="w-full" loading={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </Field>
        <FieldDescription className="text-center">
          {adminOnly ? (
            <>
              Organization account?{" "}
              <Link
                className="font-medium text-primary"
                href={routes.auth.login}
              >
                Sign in here
              </Link>
            </>
          ) : (
            <>
              New to Gatherly?{" "}
              <Link
                className="font-medium text-primary"
                href={routes.auth.register}
              >
                Create an account
              </Link>
              <span className="mx-1">·</span>
              <Link
                className="font-medium text-primary"
                href={routes.auth.adminLogin}
              >
                Platform admin
              </Link>
            </>
          )}
        </FieldDescription>
      </FieldGroup>
    </form>
  );
}

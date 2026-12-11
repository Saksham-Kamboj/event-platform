"use client";

import { useState, useTransition } from "react";
import { KeyRound, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { requestProfilePasswordReset } from "@/server/actions/password-reset";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type ProfilePasswordResetCardProps = {
  email: string;
};

/** Renders the profile password-change card using the email reset-link flow. */
export function ProfilePasswordResetCard({
  email,
}: Readonly<ProfilePasswordResetCardProps>) {
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSendResetLink() {
    setError("");
    setStatusMessage("");

    startTransition(async () => {
      const result = await requestProfilePasswordReset();
      if (result.ok) {
        setStatusMessage(result.message);
        toast.success(result.message);
      } else {
        setError(result.error);
        toast.error(result.error);
      }
    });
  }

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle>Change password</CardTitle>
        <CardDescription>
          Send a password reset link to your registered email address.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          We will email a 30-minute reset link to{" "}
          <span className="font-medium text-foreground">{email}</span>.
        </p>

        {statusMessage ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            <MailCheck
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400"
            />
            <div className="space-y-1">
              <p className="font-medium">{statusMessage}</p>
              <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
                Open the link in your inbox to set a new password. If you do not
                see it soon, check your spam folder.
              </p>
            </div>
          </div>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}

        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={handleSendResetLink}
        >
          <KeyRound aria-hidden="true" className="size-4" />
          {pending ? "Sending reset link..." : "Send password reset link"}
        </Button>
      </CardContent>
    </Card>
  );
}

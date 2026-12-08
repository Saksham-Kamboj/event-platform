"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerOrganization } from "@/server/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(form: FormData) {
    setPending(true);
    setError("");
    const result = await registerOrganization(Object.fromEntries(form));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/login?created=1");
  }
  return (
    <form action={submit} className="space-y-3">
      <div>
        <Label htmlFor="organization-name">Organization name</Label>
        <Input
          id="organization-name"
          name="organizationName"
          required
          minLength={2}
          placeholder="Acme Events"
        />
      </div>
      <div>
        <Label htmlFor="organization-email">Work email</Label>
        <Input
          id="organization-email"
          name="email"
          type="email"
          required
          placeholder="you@company.com"
        />
      </div>
      <div>
        <Label htmlFor="organization-phone">Phone</Label>
        <Input
          id="organization-phone"
          name="phone"
          required
          placeholder="+91 98765 43210"
        />
      </div>
      <div>
        <Label htmlFor="organization-password">Password</Label>
        <Input
          id="organization-password"
          name="password"
          type="password"
          required
          minLength={8}
          placeholder="At least 8 characters"
        />
      </div>
      <div>
        <Label htmlFor="organization-description">
          Description <span className="muted font-normal">(optional)</span>
        </Label>
        <Textarea
          id="organization-description"
          name="description"
          rows={2}
          placeholder="Tell attendees about your organization"
        />
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Creating account…" : "Create organization"}
      </Button>
      <p className="text-center text-sm muted">
        Already registered?{" "}
        <Link className="text-indigo-600 font-semibold" href="/login">
          Sign in
        </Link>
      </p>
    </form>
  );
}

"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Save } from "lucide-react";
import { updateAccountProfile } from "@/server/actions/profile";
import { profileSchema } from "@/lib/validations/profile";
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

type ProfileFormProps = {
  profile: {
    name: string;
    email: string;
    phone: string;
    description: string;
    logoUrl: string | null;
  };
};

export function ProfileForm({ profile }: ProfileFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const raw = Object.fromEntries(form.entries());
    const parsed = profileSchema.safeParse({
      ...raw,
      removeLogo: raw.removeLogo === "on",
    });
    setError("");
    setFieldErrors({});
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      toast.error("Please review the highlighted fields.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await updateAccountProfile(form);
        if (!result.ok) {
          setError(result.error);
          setFieldErrors(
            "fieldErrors" in result ? (result.fieldErrors ?? {}) : {},
          );
          toast.error(result.error);
          return;
        }
        toast.success("Profile updated");
        router.refresh();
      } catch {
        const message = "Could not save your profile. Please try again.";
        setError(message);
        toast.error(message);
      }
    });
  }

  return (
    <form
      onSubmit={submit}
      onChange={() => {
        setError("");
        setFieldErrors({});
      }}
      className="space-y-5"
    >
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="profile-name">Name</FieldLabel>
            <Input
              id="profile-name"
              name="name"
              autoComplete="organization"
              defaultValue={profile.name}
              required
              minLength={2}
              maxLength={100}
              aria-invalid={Boolean(fieldErrors.name)}
            />
            {fieldErrors.name && <FieldError>{fieldErrors.name}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-email">Email</FieldLabel>
            <Input
              id="profile-email"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={profile.email}
              required
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email && <FieldError>{fieldErrors.email}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-phone">Phone</FieldLabel>
            <Input
              id="profile-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              defaultValue={profile.phone}
              required
              minLength={7}
              maxLength={20}
              aria-invalid={Boolean(fieldErrors.phone)}
            />
            {fieldErrors.phone && <FieldError>{fieldErrors.phone}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-logo">Logo</FieldLabel>
            <Input
              id="profile-logo"
              name="logoFile"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-invalid={Boolean(fieldErrors.logoFile)}
            />
            <FieldDescription>
              Optional. JPG, PNG or WebP, up to 5 MB. Saved to Cloudinary.
            </FieldDescription>
            {fieldErrors.logoFile && (
              <FieldError>{fieldErrors.logoFile}</FieldError>
            )}
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="profile-description">Description</FieldLabel>
          <Textarea
            id="profile-description"
            name="description"
            defaultValue={profile.description}
            maxLength={500}
            rows={3}
            placeholder="Tell people about your organization"
            aria-invalid={Boolean(fieldErrors.description)}
          />
          {fieldErrors.description && (
            <FieldError>{fieldErrors.description}</FieldError>
          )}
        </Field>
        {profile.logoUrl && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              name="removeLogo"
              type="checkbox"
              className="size-4 accent-primary"
            />
            Remove current logo
          </label>
        )}
        {error && <FieldError>{error}</FieldError>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p className="text-sm text-muted-foreground">
            <Camera className="mr-1.5 inline size-4" aria-hidden="true" />
            Your profile details appear across Gatherly.
          </p>
          <Button type="submit" loading={pending}>
            <Save aria-hidden="true" />
            {pending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

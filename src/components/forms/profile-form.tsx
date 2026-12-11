"use client";

import { useRef, useState, useTransition, type SubmitEvent } from "react";
import { toast } from "sonner";
import { Camera, Save } from "lucide-react";
import { updateAccountProfile } from "@/server/actions/profile";
import { profileSchema } from "@/lib/validations/profile";
import { collectFieldErrors } from "@/lib/validations/errors";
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
import { Checkbox } from "@/components/ui/checkbox";

type ProfileFormProps = {
  profile: {
    name: string;
    email: string;
    phone: string;
    description: string;
    logoUrl: string | null;
  };
};

/** Renders the profile form component. */
export function ProfileForm({ profile }: Readonly<ProfileFormProps>) {
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [removeLogo, setRemoveLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  /** Handles submit. */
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
      setFieldErrors(collectFieldErrors(parsed.error.issues));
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
        setRemoveLogo(false);
        if (logoInputRef.current) logoInputRef.current.value = "";
        toast.success("Profile updated");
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
      noValidate
      onChange={() => {
        setError("");
        setFieldErrors({});
      }}
      className="space-y-4"
    >
      <FieldGroup className="gap-2">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="profile-name" required>
              Name
            </FieldLabel>
            <Input
              id="profile-name"
              name="name"
              autoComplete="organization"
              defaultValue={profile.name}
              required
              minLength={2}
              maxLength={100}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={
                fieldErrors.name ? "profile-name-error" : undefined
              }
            />
            {fieldErrors.name && (
              <FieldError id="profile-name-error">
                {fieldErrors.name}
              </FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-email" required>
              Email
            </FieldLabel>
            <Input
              id="profile-email"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={profile.email}
              required
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? "profile-email-error" : undefined
              }
            />
            {fieldErrors.email && (
              <FieldError id="profile-email-error">
                {fieldErrors.email}
              </FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-phone" required>
              Phone
            </FieldLabel>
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
              aria-describedby={
                fieldErrors.phone ? "profile-phone-error" : undefined
              }
            />
            {fieldErrors.phone && (
              <FieldError id="profile-phone-error">
                {fieldErrors.phone}
              </FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-logo">Logo</FieldLabel>
            <Input
              ref={logoInputRef}
              id="profile-logo"
              name="logoFile"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                if (event.currentTarget.files?.length) {
                  setRemoveLogo(false);
                }
              }}
              aria-invalid={Boolean(fieldErrors.logoFile)}
              aria-describedby={
                fieldErrors.logoFile
                  ? "profile-logo-hint profile-logo-error"
                  : "profile-logo-hint"
              }
            />
            <FieldDescription id="profile-logo-hint">
              Optional. JPG, PNG or WebP, up to 5 MB. Saved to Cloudinary.
            </FieldDescription>
            {fieldErrors.logoFile && (
              <FieldError id="profile-logo-error">
                {fieldErrors.logoFile}
              </FieldError>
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
            aria-describedby={
              fieldErrors.description ? "profile-description-error" : undefined
            }
          />
          {fieldErrors.description && (
            <FieldError id="profile-description-error">
              {fieldErrors.description}
            </FieldError>
          )}
        </Field>
        {profile.logoUrl && (
          <Field orientation="horizontal" className="items-center">
            <Checkbox
              id="profile-remove-logo"
              name="removeLogo"
              checked={removeLogo}
              onCheckedChange={(checked) => {
                const next = checked === true;
                setRemoveLogo(next);
                if (next && logoInputRef.current) {
                  logoInputRef.current.value = "";
                }
              }}
            />
            <FieldLabel htmlFor="profile-remove-logo">
              Remove current logo
            </FieldLabel>
          </Field>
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

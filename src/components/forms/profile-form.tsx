"use client";

import { useEffect, useState, useTransition, type SubmitEvent } from "react";
import { toast } from "sonner";
import { Camera, Save, X } from "lucide-react";
import { updateAccountProfile } from "@/server/actions/profile";
import { profileSchema } from "@/lib/validations/profile";
import { collectFieldErrors } from "@/lib/validations/errors";
import { ImageCropDialog } from "@/components/shared/image-crop-dialog";
import { PreviewableImage } from "@/components/shared/image-lightbox";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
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

/** Renders the profile form component. */
export function ProfileForm({ profile }: Readonly<ProfileFormProps>) {
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [removeLogo, setRemoveLogo] = useState(false);
  const [selectedLogo, setSelectedLogo] = useState<{
    file: File;
    previewUrl: string;
  } | null>(null);
  const [cropCandidate, setCropCandidate] = useState<{
    id: number;
    file: File;
  } | null>(null);
  const [cropSeq, setCropSeq] = useState(0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const previewUrl = selectedLogo?.previewUrl;
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [selectedLogo]);

  /** Handles submit. */
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (selectedLogo) {
      form.set("logoFile", selectedLogo.file);
    } else {
      form.delete("logoFile");
    }
    if (removeLogo) {
      form.set("removeLogo", "on");
    } else {
      form.delete("removeLogo");
    }

    const raw = Object.fromEntries(form.entries());
    const parsed = profileSchema.safeParse({
      ...raw,
      removeLogo,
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
        setSelectedLogo(null);
        toast.success("Profile updated");
      } catch {
        const message = "Could not save your profile. Please try again.";
        setError(message);
        toast.error(message);
      }
    });
  }

  function handleLogoPicked(file: File) {
    setSelectedLogo({
      file,
      previewUrl: URL.createObjectURL(file),
    });
    setRemoveLogo(false);
    setCropCandidate(null);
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
              placeholder="Acme Events"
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
              placeholder="you@company.com"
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
              placeholder="+91 98765 43210"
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
              id="profile-logo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="cursor-pointer"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (!file) return;
                const nextSeq = cropSeq + 1;
                setCropSeq(nextSeq);
                setCropCandidate({ id: nextSeq, file });
              }}
              aria-invalid={Boolean(fieldErrors.logoFile)}
              aria-describedby={
                fieldErrors.logoFile
                  ? "profile-logo-hint profile-logo-error"
                  : "profile-logo-hint"
              }
            />
            {fieldErrors.logoFile && (
              <FieldError id="profile-logo-error">
                {fieldErrors.logoFile}
              </FieldError>
            )}
            {selectedLogo && (
              <div className="flex items-center justify-between gap-2 rounded-md border border-border p-1.5">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="relative size-10 shrink-0 overflow-hidden rounded-md bg-muted">
                    <PreviewableImage
                      src={selectedLogo.previewUrl}
                      alt="Selected logo preview"
                      caption={selectedLogo.file.name}
                    />
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {selectedLogo.file.name}
                  </p>
                </div>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label="Clear selected logo"
                  onClick={() => setSelectedLogo(null)}
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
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
                if (next) setSelectedLogo(null);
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

      <ImageCropDialog
        key={cropCandidate ? `profile-logo-${cropCandidate.id}` : "closed"}
        open={Boolean(cropCandidate)}
        file={cropCandidate?.file ?? null}
        queueIndex={0}
        queueTotal={1}
        defaultAspect="1:1"
        onConfirm={handleLogoPicked}
        onUseOriginal={handleLogoPicked}
        onCancel={() => setCropCandidate(null)}
      />
    </form>
  );
}

"use client";

import Image from "next/image";
import { useState } from "react";
import { routes } from "@/lib/routes";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EventFieldError } from "@/components/forms/event-field-error";
import { z } from "zod";

export type CloudinaryMediaKind = "banner" | "logo" | "gallery";

const uploadResponseSchema = z.object({
  url: z
    .string()
    .url()
    .refine((value) => value.startsWith("https://res.cloudinary.com/"))
    .optional(),
  error: z.string().optional(),
});

type Props = {
  kind: CloudinaryMediaKind;
  label: string;
  initialUrl: string;
  fieldError?: string;
  fieldName?: string | null;
  showPreview?: boolean;
  disabled?: boolean;
  onUploaded?: (url: string) => void;
  onPendingChange: (kind: CloudinaryMediaKind, pending: boolean) => void;
};

export function CloudinaryImageField({
  kind,
  label,
  initialUrl,
  fieldError,
  fieldName,
  showPreview = true,
  disabled = false,
  onUploaded,
  onPendingChange,
}: Props) {
  const [url, setUrl] = useState(initialUrl);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const id = `event-${kind}-upload`;
  const defaultFieldName =
    kind === "banner" ? "bannerUrl" : kind === "logo" ? "logoUrl" : undefined;
  const inputName = fieldName === undefined ? defaultFieldName : fieldName;

  async function upload(file: File) {
    setUploading(true);
    setUploadError("");
    onPendingChange(kind, true);

    try {
      const body = new FormData();
      body.set("file", file);
      body.set("kind", kind);
      const response = await fetch(routes.api.upload, {
        method: "POST",
        body,
      });

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      const parsed = uploadResponseSchema.safeParse(payload);
      if (!response.ok || !parsed.success || !parsed.data.url) {
        const message = parsed.success
          ? (parsed.data.error ?? "Could not upload this image.")
          : "The upload service returned an invalid response.";
        setUploadError(message);
        toast.error(message);
        return;
      }

      if (onUploaded) onUploaded(parsed.data.url);
      else setUrl(parsed.data.url);
      toast.success(`${label} uploaded`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not upload this image.";
      setUploadError(message);
      toast.error(message);
    } finally {
      setUploading(false);
      onPendingChange(kind, false);
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={uploading || disabled}
        className="cursor-pointer"
        aria-invalid={Boolean(fieldError || uploadError)}
        aria-describedby={`${id}-error`}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void upload(file);
        }}
      />
      {inputName && <input type="hidden" name={inputName} value={url} />}
      <EventFieldError id={`${id}-error`} message={fieldError} />
      <p className="text-xs text-muted-foreground">
        JPG, PNG or WebP; up to 5 MB.
      </p>
      {uploading && (
        <Button type="button" size="sm" variant="outline" loading disabled>
          Uploading…
        </Button>
      )}
      {uploadError && (
        <Alert variant="destructive">
          <AlertDescription>{uploadError}</AlertDescription>
        </Alert>
      )}
      {showPreview && url && (
        <div className="space-y-2">
          <div
            className={
              kind === "banner"
                ? "relative h-36 overflow-hidden rounded-lg border bg-muted"
                : "relative size-24 overflow-hidden rounded-lg border bg-muted"
            }
          >
            <Image
              src={url}
              alt={`${label} preview`}
              fill
              unoptimized
              className="object-cover"
            />
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={uploading}
            onClick={() => setUrl("")}
          >
            Remove image
          </Button>
        </div>
      )}
    </div>
  );
}

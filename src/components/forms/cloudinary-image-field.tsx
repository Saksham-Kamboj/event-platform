"use client";

import Image from "next/image";
import { useState } from "react";
import { routes } from "@/lib/routes";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EventFieldError } from "@/components/forms/event-field-error";
import { z } from "zod";

export type CloudinaryMediaKind = "banner" | "logo" | "gallery" | "section";

const uploadResponseSchema = z.object({
  url: z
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
  id?: string;
  showPreview?: boolean;
  disabled?: boolean;
  onUploaded?: (url: string) => void;
  onPendingChange: (kind: CloudinaryMediaKind, pending: boolean) => void;
};

/** Renders the cloudinary image field component. */
export function CloudinaryImageField({
  kind,
  label,
  initialUrl,
  fieldError,
  fieldName,
  id,
  showPreview = true,
  disabled = false,
  onUploaded,
  onPendingChange,
}: Readonly<Props>) {
  const [localValue, setLocalValue] = useState({ initialUrl, url: initialUrl });
  const url =
    localValue.initialUrl === initialUrl ? localValue.url : initialUrl;
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const inputId = id ?? `event-${kind}-upload`;
  const defaultFieldNameByKind = {
    banner: "bannerUrl",
    logo: "logoUrl",
    gallery: undefined,
    section: undefined,
  } as const;
  const defaultFieldName = defaultFieldNameByKind[kind];
  const inputName = fieldName === undefined ? defaultFieldName : fieldName;

  /** Uploads the upload file to its configured storage. */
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

      setLocalValue({ initialUrl, url: parsed.data.url });
      onUploaded?.(parsed.data.url);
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
      <Label htmlFor={inputId}>{label}</Label>
      <Input
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={uploading || disabled}
        className="cursor-pointer"
        aria-invalid={Boolean(fieldError || uploadError)}
        aria-describedby={
          fieldError || uploadError ? `${inputId}-error` : undefined
        }
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void upload(file);
        }}
      />
      {inputName && <input type="hidden" name={inputName} value={url} />}
      <EventFieldError
        id={`${inputId}-error`}
        message={fieldError || uploadError}
      />
      <p className="text-xs text-muted-foreground">
        JPG, PNG or WebP; up to 5 MB.
      </p>
      {uploading && (
        <Button type="button" size="sm" variant="outline" loading disabled>
          Uploading…
        </Button>
      )}
      {showPreview && url && (
        <div className="space-y-2">
          <div
            className={
              kind === "banner"
                ? "relative h-36 overflow-hidden rounded-md border bg-muted"
                : "relative size-24 overflow-hidden rounded-md border bg-muted"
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
            onClick={() => {
              setLocalValue({ initialUrl, url: "" });
              onUploaded?.("");
            }}
          >
            Remove image
          </Button>
        </div>
      )}
    </div>
  );
}

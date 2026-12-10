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
  multiple?: boolean;
  maxFiles?: number;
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
  multiple = false,
  maxFiles,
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

  /** Uploads a single image file and returns its uploaded URL on success. */
  async function uploadSingleFile(file: File): Promise<string | null> {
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
      return null;
    }

    return parsed.data.url;
  }

  /** Uploads one or more selected files to storage while respecting any file limit. */
  async function uploadFiles(selectedFiles: File[]) {
    if (!selectedFiles.length) return;

    let filesToUpload = selectedFiles;
    if (maxFiles !== undefined && selectedFiles.length > maxFiles) {
      if (maxFiles <= 0) {
        toast.error("Maximum image limit reached.");
        return;
      }
      filesToUpload = selectedFiles.slice(0, maxFiles);
      toast.warning(
        `Only ${maxFiles} more image${maxFiles === 1 ? "" : "s"} can be added; uploading the first ${maxFiles}.`,
      );
    }

    setUploading(true);
    setUploadError("");
    onPendingChange(kind, true);

    try {
      const uploadedUrls = await Promise.all(
        filesToUpload.map((file) => uploadSingleFile(file)),
      );
      const validUrls = uploadedUrls.filter(
        (uploadedUrl): uploadedUrl is string => Boolean(uploadedUrl),
      );

      for (const uploadedUrl of validUrls) {
        if (!multiple) {
          setLocalValue({ initialUrl, url: uploadedUrl });
        }
        onUploaded?.(uploadedUrl);
      }

      if (validUrls.length === 1) {
        toast.success(`${label} uploaded`);
      } else if (validUrls.length > 1) {
        toast.success(`${validUrls.length} images uploaded`);
      }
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
        multiple={multiple}
        disabled={uploading || disabled}
        className="cursor-pointer"
        aria-invalid={Boolean(fieldError || uploadError)}
        aria-describedby={
          fieldError || uploadError ? `${inputId}-error` : undefined
        }
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          if (files.length) void uploadFiles(files);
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
        <div className="w-full space-y-2 rounded-md border border-border p-2">
          <div
            className={
              kind === "logo"
                ? "relative mx-auto size-32 overflow-hidden rounded-md bg-muted"
                : "relative aspect-video w-full overflow-hidden rounded-md bg-muted"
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
            className="w-full"
            disabled={uploading}
            onClick={() => {
              setLocalValue({ initialUrl, url: "" });
              onUploaded?.("");
            }}
          >
            Remove
          </Button>
        </div>
      )}
    </div>
  );
}

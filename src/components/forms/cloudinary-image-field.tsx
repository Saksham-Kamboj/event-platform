"use client";

import { useRef, useState } from "react";
import { routes } from "@/lib/routes";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EventFieldError } from "@/components/forms/event-field-error";
import { ImageCropDialog } from "@/components/shared/image-crop-dialog";
import { PreviewableImage } from "@/components/shared/image-lightbox";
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
  const [cropQueue, setCropQueue] = useState<{
    id: number;
    files: File[];
    index: number;
  } | null>(null);
  const cropQueueSequence = useRef(0);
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

  /** Queues selected files for adjustment/cropping before uploading. */
  function queueFilesForCrop(selectedFiles: File[]) {
    if (!selectedFiles.length) return;

    let filesToProcess = selectedFiles;
    if (maxFiles !== undefined && selectedFiles.length > maxFiles) {
      if (maxFiles <= 0) {
        toast.error("Maximum image limit reached.");
        return;
      }
      filesToProcess = selectedFiles.slice(0, maxFiles);
      toast.warning(
        `Only ${maxFiles} more image${maxFiles === 1 ? "" : "s"} can be added; opening the first ${maxFiles}.`,
      );
    }

    cropQueueSequence.current += 1;
    setCropQueue({
      id: cropQueueSequence.current,
      files: filesToProcess,
      index: 0,
    });
  }

  /** Uploads one file after crop/skip and advances any remaining queue items. */
  async function handleCroppedFile(fileToUpload: File) {
    const currentQueue = cropQueue;
    if (currentQueue && currentQueue.index + 1 < currentQueue.files.length) {
      setCropQueue({
        id: currentQueue.id,
        files: currentQueue.files,
        index: currentQueue.index + 1,
      });
    } else {
      setCropQueue(null);
    }

    await uploadFiles([fileToUpload]);
  }

  /** Uploads one or more selected files to storage while respecting any file limit. */
  async function uploadFiles(filesToUpload: File[]) {
    if (!filesToUpload.length) return;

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
          if (files.length) queueFilesForCrop(files);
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-2">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={
                kind === "logo"
                  ? "relative size-16 shrink-0 overflow-hidden rounded-md bg-muted"
                  : "relative aspect-video w-36 shrink-0 overflow-hidden rounded-md bg-muted"
              }
            >
              <PreviewableImage
                src={url}
                alt={`${label} preview`}
                caption={label}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Click thumbnail to preview full image.
            </p>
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
            Remove
          </Button>
        </div>
      )}
      <ImageCropDialog
        key={
          cropQueue ? `${kind}-${cropQueue.id}-${cropQueue.index}` : "closed"
        }
        open={Boolean(cropQueue)}
        file={cropQueue ? (cropQueue.files[cropQueue.index] ?? null) : null}
        queueIndex={cropQueue?.index ?? 0}
        queueTotal={cropQueue?.files.length ?? 0}
        defaultAspect={kind === "logo" ? "1:1" : "16:9"}
        onConfirm={(croppedFile) => void handleCroppedFile(croppedFile)}
        onUseOriginal={(originalFile) => void handleCroppedFile(originalFile)}
        onCancel={() => setCropQueue(null)}
      />
    </div>
  );
}

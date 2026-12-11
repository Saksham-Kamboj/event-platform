"use client";

import { useState } from "react";
import { CloudinaryImageField } from "@/components/forms/cloudinary-image-field";
import type { CloudinaryMediaKind } from "@/components/forms/cloudinary-image-field";
import { PreviewableImage } from "@/components/shared/image-lightbox";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const maxGalleryImages = 8;

type Props = {
  initialImages: string[];
  onPendingChange: (kind: CloudinaryMediaKind, pending: boolean) => void;
};

/** Renders the event gallery field component. */
export function EventGalleryField({
  initialImages,
  onPendingChange,
}: Readonly<Props>) {
  const [images, setImages] = useState(initialImages);

  /** Removes the image item from the current collection. */
  function removeImage(index: number) {
    setImages((current) =>
      current.filter((_, imageIndex) => imageIndex !== index),
    );
  }

  return (
    <div className="space-y-3">
      <Label>
        Additional event images ({images.length}/{maxGalleryImages})
      </Label>
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="space-y-2 rounded-md border border-border p-2"
            >
              <div className="relative aspect-video overflow-hidden rounded-md bg-muted">
                <PreviewableImage
                  src={url}
                  alt={`Event gallery image ${index + 1}`}
                  caption={`Event gallery image ${index + 1}`}
                />
              </div>
              <input type="hidden" name="galleryImages" value={url} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => removeImage(index)}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}
      <CloudinaryImageField
        kind="gallery"
        label={`Upload gallery images (JPG/PNG/WebP, max ${maxGalleryImages})`}
        initialUrl=""
        showPreview={false}
        multiple
        maxFiles={Math.max(0, maxGalleryImages - images.length)}
        disabled={images.length >= maxGalleryImages}
        onUploaded={(url) =>
          setImages((current) =>
            current.length < maxGalleryImages ? [...current, url] : current,
          )
        }
        onPendingChange={onPendingChange}
      />
    </div>
  );
}

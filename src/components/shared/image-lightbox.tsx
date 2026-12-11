"use client";

import Image from "next/image";
import { useState } from "react";
import { ZoomIn } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Props = {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
  imageClassName?: string;
  sizes?: string;
  width?: number;
  height?: number;
  fill?: boolean;
  preload?: boolean;
  loading?: "eager" | "lazy";
};

/** Renders an image that opens in a full-size preview dialog when clicked. */
export function PreviewableImage({
  src,
  alt,
  caption,
  className,
  imageClassName,
  sizes,
  width,
  height,
  fill = true,
  preload,
  loading,
}: Readonly<Props>) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Preview ${alt}`}
        className={cn(
          "group/preview relative block cursor-zoom-in overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          fill ? "h-full w-full" : "w-fit",
          className,
        )}
      >
        {fill ? (
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            preload={preload}
            loading={loading}
            unoptimized
            className={cn(
              "object-cover transition-transform duration-200 group-hover/preview:scale-[1.02]",
              imageClassName,
            )}
          />
        ) : (
          <Image
            src={src}
            alt={alt}
            width={width ?? 40}
            height={height ?? 40}
            preload={preload}
            loading={loading}
            unoptimized
            className={cn("object-cover", imageClassName)}
          />
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2 bottom-2 flex size-7 items-center justify-center rounded-md bg-black/60 text-white opacity-0 transition-opacity group-hover/preview:opacity-100"
        >
          <ZoomIn className="size-3.5" />
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90svh] overflow-hidden sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="truncate">{caption || alt}</DialogTitle>
            <DialogDescription className="sr-only">
              Full-size preview of {alt}
            </DialogDescription>
          </DialogHeader>
          <div className="relative flex max-h-[75svh] min-h-60 items-center justify-center overflow-hidden rounded-md bg-muted/50 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              className="max-h-[72svh] w-auto max-w-full rounded-sm object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

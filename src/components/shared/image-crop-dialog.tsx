"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCw, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type ImageCropPreset = "16:9" | "4:3" | "1:1" | "original";

type Props = {
  open: boolean;
  file: File | null;
  queueIndex: number;
  queueTotal: number;
  defaultAspect?: ImageCropPreset;
  onConfirm: (croppedFile: File) => void;
  onUseOriginal: (originalFile: File) => void;
  onCancel: () => void;
};

type ImageDimensions = { width: number; height: number };

const PRESET_RATIOS: Record<Exclude<ImageCropPreset, "original">, number> = {
  "16:9": 16 / 9,
  "4:3": 4 / 3,
  "1:1": 1,
};

const PREVIEW_MAX_WIDTH = 520;
const PREVIEW_MAX_HEIGHT = 320;
const OUTPUT_MAX_DIMENSION = 1600;

/** Computes the fitted crop frame dimensions inside the preview stage. */
function getStageFrame(aspect: number) {
  let width = PREVIEW_MAX_WIDTH;
  let height = width / aspect;
  if (height > PREVIEW_MAX_HEIGHT) {
    height = PREVIEW_MAX_HEIGHT;
    width = height * aspect;
  }
  return {
    width: Math.round(width),
    height: Math.round(height),
  };
}

/** Renders an interactive crop, zoom, pan, and rotate dialog before uploading an image. */
export function ImageCropDialog({
  open,
  file,
  queueIndex,
  queueTotal,
  defaultAspect = "16:9",
  onConfirm,
  onUseOriginal,
  onCancel,
}: Readonly<Props>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const [naturalSize, setNaturalSize] = useState<ImageDimensions | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [preset, setPreset] = useState<ImageCropPreset>(defaultAspect);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    const reader = new FileReader();
    reader.onload = () => {
      if (cancelled || typeof reader.result !== "string") return;
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        loadedImageRef.current = img;
        setLoadError(false);
        setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = () => {
        if (!cancelled) setLoadError(true);
      };
      img.src = reader.result;
    };
    reader.onerror = () => {
      if (!cancelled) setLoadError(true);
    };
    reader.readAsDataURL(file);
    return () => {
      cancelled = true;
      if (reader.readyState === FileReader.LOADING) {
        reader.abort();
      }
    };
  }, [file]);

  const rotatedNatural = useMemo(() => {
    if (!naturalSize) return { width: 16, height: 9 };
    const isRightAngle = rotation % 180 !== 0;
    return isRightAngle
      ? { width: naturalSize.height, height: naturalSize.width }
      : naturalSize;
  }, [naturalSize, rotation]);

  const activeAspect =
    preset === "original"
      ? rotatedNatural.width / rotatedNatural.height
      : PRESET_RATIOS[preset];

  const frame = useMemo(() => getStageFrame(activeAspect), [activeAspect]);

  /** Draws the current image transform onto a target 2D canvas context. */
  function drawTransformedImage(
    context: CanvasRenderingContext2D,
    targetWidth: number,
    targetHeight: number,
    scaleMultiplier: number,
  ) {
    const img = loadedImageRef.current;
    if (!img) return;

    const baseScale = Math.max(
      targetWidth / rotatedNatural.width,
      targetHeight / rotatedNatural.height,
    );
    const drawScale = baseScale * zoom;

    context.clearRect(0, 0, targetWidth, targetHeight);
    context.save();
    context.translate(
      targetWidth / 2 + offset.x * scaleMultiplier,
      targetHeight / 2 + offset.y * scaleMultiplier,
    );
    context.rotate((rotation * Math.PI) / 180);
    context.scale(drawScale, drawScale);
    context.drawImage(
      img,
      -img.naturalWidth / 2,
      -img.naturalHeight / 2,
      img.naturalWidth,
      img.naturalHeight,
    );
    context.restore();
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = loadedImageRef.current;
    if (!canvas || !img || !naturalSize) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    drawTransformedImage(context, frame.width, frame.height, 1);
  });

  /** Exports the cropped canvas into a File matching supported upload types. */
  async function handleConfirm() {
    if (!file || !loadedImageRef.current || !naturalSize) return;
    setProcessing(true);

    try {
      const targetWidth =
        activeAspect >= 1
          ? Math.min(OUTPUT_MAX_DIMENSION, Math.round(rotatedNatural.width))
          : Math.min(
              OUTPUT_MAX_DIMENSION,
              Math.round(rotatedNatural.height * activeAspect),
            );
      const safeWidth = Math.max(400, targetWidth);
      const safeHeight = Math.max(225, Math.round(safeWidth / activeAspect));

      const outputCanvas = document.createElement("canvas");
      outputCanvas.width = safeWidth;
      outputCanvas.height = safeHeight;
      const context = outputCanvas.getContext("2d");
      if (!context) {
        onUseOriginal(file);
        return;
      }

      const outputType =
        file.type === "image/png" || file.type === "image/webp"
          ? file.type
          : "image/jpeg";
      drawTransformedImage(
        context,
        safeWidth,
        safeHeight,
        safeWidth / frame.width,
      );

      const blob = await new Promise<Blob | null>((resolve) =>
        outputCanvas.toBlob(resolve, outputType, 0.92),
      );
      if (!blob) {
        onUseOriginal(file);
        return;
      }

      const extension = outputType.split("/")[1] ?? "jpg";
      const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
      const croppedFile = new File([blob], `${baseName}.${extension}`, {
        type: outputType,
      });
      onConfirm(croppedFile);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            Adjust &amp; crop image
            {queueTotal > 1 ? ` (${queueIndex + 1} of ${queueTotal})` : ""}
          </DialogTitle>
          <DialogDescription>
            Drag to reposition, adjust zoom or aspect ratio, or upload the
            original image.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["16:9", "4:3", "1:1", "original"] as const).map((option) => (
                <Button
                  key={option}
                  type="button"
                  size="sm"
                  variant={preset === option ? "default" : "outline"}
                  onClick={() => {
                    setPreset(option);
                    setOffset({ x: 0, y: 0 });
                  }}
                >
                  {option === "original" ? "Original" : option}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setRotation((current) => (current + 90) % 360)}
              >
                <RotateCw aria-hidden="true" />
                Rotate
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setZoom(1);
                  setRotation(0);
                  setOffset({ x: 0, y: 0 });
                  setPreset(defaultAspect);
                }}
              >
                <RotateCcw aria-hidden="true" />
                Reset
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-md border bg-muted/50 p-3">
            {loadError ? (
              <p className="py-12 text-sm text-destructive">
                Could not preview this image. You can still use the original
                file.
              </p>
            ) : (
              <canvas
                ref={(node) => {
                  canvasRef.current = node;
                  if (node && loadedImageRef.current && naturalSize) {
                    const context = node.getContext("2d");
                    if (context) {
                      drawTransformedImage(
                        context,
                        frame.width,
                        frame.height,
                        1,
                      );
                    }
                  }
                }}
                width={frame.width}
                height={frame.height}
                className="max-w-full cursor-grab touch-none rounded-sm border border-border bg-background active:cursor-grabbing"
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  dragStateRef.current = {
                    active: true,
                    startX: event.clientX,
                    startY: event.clientY,
                    originX: offset.x,
                    originY: offset.y,
                  };
                }}
                onPointerMove={(event) => {
                  if (!dragStateRef.current.active) return;
                  setOffset({
                    x:
                      dragStateRef.current.originX +
                      (event.clientX - dragStateRef.current.startX),
                    y:
                      dragStateRef.current.originY +
                      (event.clientY - dragStateRef.current.startY),
                  });
                }}
                onPointerUp={(event) => {
                  dragStateRef.current.active = false;
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  }
                }}
                onPointerCancel={() => {
                  dragStateRef.current.active = false;
                }}
              />
            )}
          </div>

          <div className="flex items-center gap-3">
            <ZoomOut
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <input
              type="range"
              aria-label="Zoom image"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(event) => setZoom(Number(event.currentTarget.value))}
              className="h-2 w-full cursor-pointer accent-primary"
            />
            <ZoomIn
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">
              {zoom.toFixed(1)}x
            </span>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={processing}
            onClick={onCancel}
          >
            Cancel
          </Button>
          {file && (
            <Button
              type="button"
              variant="secondary"
              disabled={processing}
              onClick={() => onUseOriginal(file)}
            >
              Use original
            </Button>
          )}
          <Button
            type="button"
            loading={processing}
            disabled={!naturalSize || processing}
            onClick={() => void handleConfirm()}
          >
            Crop &amp; upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

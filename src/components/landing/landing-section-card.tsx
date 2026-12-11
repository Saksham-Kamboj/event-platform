"use client";

import { ArrowDown, ArrowUp, GripVertical, Trash2 } from "lucide-react";
import { CSS } from "@dnd-kit/utilities";
import { useSortable } from "@dnd-kit/sortable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { LandingSectionFields } from "@/components/landing/landing-section-fields";
import type { CloudinaryMediaKind } from "@/components/forms/cloudinary-image-field";
import {
  landingSectionLabels,
  type LandingSection,
} from "@/lib/validations/landing-page";

type Props = {
  eventMode: "ONLINE" | "OFFLINE";
  section: LandingSection;
  index: number;
  total: number;
  visibleCount: number;
  errors: Record<string, string>;
  onChange: (section: LandingSection) => void;
  onUploadPending: (kind: CloudinaryMediaKind, pending: boolean) => void;
  onMove: (from: number, to: number) => void;
  onRemove: (id: string) => void;
};

/** Renders the landing section card component. */
export function LandingSectionCard({
  eventMode,
  section,
  index,
  total,
  visibleCount,
  errors,
  onChange,
  onUploadPending,
  onMove,
  onRemove,
}: Readonly<Props>) {
  const {
    attributes,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id });

  return (
    <Card
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={isDragging ? "relative z-10 opacity-80" : undefined}
    >
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            ref={setActivatorNodeRef}
            type="button"
            variant="ghost"
            size="icon-sm"
            className="cursor-grab touch-none active:cursor-grabbing"
            aria-label={`Drag ${landingSectionLabels[section.type]} to reorder`}
            {...attributes}
            {...listeners}
          >
            <GripVertical aria-hidden="true" />
          </Button>
          <CardTitle className="truncate">
            {landingSectionLabels[section.type]}
          </CardTitle>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Move ${landingSectionLabels[section.type]} up`}
            disabled={index === 0}
            onClick={() => onMove(index, index - 1)}
          >
            <ArrowUp aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Move ${landingSectionLabels[section.type]} down`}
            disabled={index === total - 1}
            onClick={() => onMove(index, index + 1)}
          >
            <ArrowDown aria-hidden="true" />
          </Button>
          {section.type !== "contact" && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${landingSectionLabels[section.type]}`}
              onClick={() => onRemove(section.id)}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {section.type !== "contact" && (
          <div className="flex items-center gap-2">
            <Checkbox
              id={`section-${section.id}-visible`}
              checked={section.visible}
              disabled={section.visible && visibleCount === 1}
              onCheckedChange={(checked) =>
                onChange({ ...section, visible: checked === true })
              }
            />
            <Label htmlFor={`section-${section.id}-visible`}>
              Show this section on the public page
            </Label>
          </div>
        )}
        <LandingSectionFields
          eventMode={eventMode}
          section={section}
          index={index}
          errors={errors}
          onChange={onChange}
          onUploadPending={onUploadPending}
        />
      </CardContent>
    </Card>
  );
}

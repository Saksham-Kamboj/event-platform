"use client";

import { useId, useState } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerItem,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
} from "@/components/ui/dropdown-menu";
import { LandingSectionCard } from "@/components/landing/landing-section-card";
import type { CloudinaryMediaKind } from "@/components/forms/cloudinary-image-field";
import { createDefaultLandingSection } from "@/lib/landing-page-defaults";
import {
  landingSectionLabels,
  landingSectionTypes,
  type LandingPageData,
  type LandingSection,
  type LandingSectionType,
} from "@/lib/validations/landing-page";

type Props = {
  eventMode: "ONLINE" | "OFFLINE";
  sections: LandingPageData["sections"];
  availableTypes: LandingSectionType[];
  addDialogOpen: boolean;
  onAddDialogOpenChange: (open: boolean) => void;
  errors: Record<string, string>;
  onChange: (sections: LandingPageData["sections"]) => void;
  onUploadPending: (kind: CloudinaryMediaKind, pending: boolean) => void;
};

/** Renders the landing page section editor component. */
export function LandingPageSectionEditor({
  eventMode,
  sections,
  availableTypes,
  addDialogOpen,
  onAddDialogOpenChange,
  errors,
  onChange,
  onUploadPending,
}: Readonly<Props>) {
  const [selectedType, setSelectedType] = useState<LandingSectionType | "">("");
  const dndId = useId();
  const sensors = useSensors(
    useSensor(MouseSensor),
    useSensor(TouchSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  /** Adds a new landing-page section of the selected type. */
  function addSection() {
    if (!selectedType || sections.length >= landingSectionTypes.length) return;
    onChange([
      ...sections,
      createDefaultLandingSection(
        selectedType,
        "",
        `${selectedType}-${crypto.randomUUID()}`,
      ),
    ]);
    setSelectedType("");
    onAddDialogOpenChange(false);
  }

  /** Updates the section record using the supplied values. */
  function updateSection(updatedSection: LandingSection) {
    onChange(
      sections.map((section) =>
        section.id === updatedSection.id ? updatedSection : section,
      ),
    );
  }

  /** Removes the section item from the current collection. */
  function removeSection(id: string) {
    const target = sections.find((section) => section.id === id);
    if (target?.type === "contact" || sections.length <= 1) return;
    onChange(sections.filter((section) => section.id !== id));
  }

  /** Handles section. */
  function moveSection(from: number, to: number) {
    if (to < 0 || to >= sections.length) return;
    onChange(arrayMove(sections, from, to));
  }

  /** Handles drag end. */
  function handleDragEnd(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) return;
    const from = sections.findIndex(
      (section) => section.id === String(event.active.id),
    );
    /** Converts or formats the supplied value for its consumer. */
    const to = sections.findIndex(
      (section) => section.id === String(event.over?.id),
    );
    if (from >= 0 && to >= 0) moveSection(from, to);
  }

  return (
    <>
      <Dialog open={addDialogOpen} onOpenChange={onAddDialogOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add section</DialogTitle>
            <DialogDescription>
              Choose a section to add to your public event page.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <span className="text-sm font-medium">
              Section type{" "}
              <span aria-hidden="true" className="text-destructive">
                *
              </span>
            </span>
            <DropdownMenuPicker
              value={selectedType}
              onValueChange={(value) => {
                const nextType = availableTypes.find((type) => type === value);
                if (nextType) setSelectedType(nextType);
              }}
            >
              <DropdownMenuPickerTrigger
                className="w-full"
                aria-label="Section type"
              >
                <DropdownMenuPickerValue placeholder="Choose a section to add" />
              </DropdownMenuPickerTrigger>
              <DropdownMenuPickerContent>
                {availableTypes.map((type) => (
                  <DropdownMenuPickerItem key={type} value={type}>
                    {landingSectionLabels[type]}
                  </DropdownMenuPickerItem>
                ))}
              </DropdownMenuPickerContent>
            </DropdownMenuPicker>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onAddDialogOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={addSection}
              disabled={!selectedType || availableTypes.length === 0}
            >
              Add section
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle>Page sections</CardTitle>
          <p className="text-sm text-muted-foreground">
            Drag sections or use the arrow buttons to change their public-page
            order.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {errors.sections && (
            <p role="alert" className="text-sm text-destructive">
              {errors.sections}
            </p>
          )}
          <DndContext
            id={dndId}
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={sections.map((section) => section.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {sections.map((section, index) => (
                  <LandingSectionCard
                    key={section.id}
                    eventMode={eventMode}
                    section={section}
                    index={index}
                    total={sections.length}
                    visibleCount={
                      sections.filter((item) => item.visible).length
                    }
                    errors={errors}
                    onChange={updateSection}
                    onUploadPending={onUploadPending}
                    onMove={moveSection}
                    onRemove={removeSection}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </CardContent>
      </Card>
    </>
  );
}

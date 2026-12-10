"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerItem,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { EventFieldError } from "@/components/forms/event-field-error";
import {
  IstDateInput,
  IstTimeInput,
} from "@/components/forms/ist-date-time-inputs";
import type {
  EventFormErrors,
  EventFormValues,
} from "@/components/forms/event-form-types";

type Props = {
  values: EventFormValues;
  errors: EventFormErrors;
};

/** Renders the event basic fields component. */
export function EventBasicFields({ values, errors }: Readonly<Props>) {
  const [mode, setMode] = useState<"ONLINE" | "OFFLINE">(values.mode);
  const categories = [
    "Technology",
    "Education",
    "Business",
    "Arts & Culture",
    "Community",
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Event details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="event-name" required>
              Event name
            </Label>
            <Input
              id="event-name"
              name="name"
              required
              minLength={3}
              maxLength={120}
              defaultValue={values.name}
              placeholder="TechFest 2027"
              aria-invalid={Boolean(errors.name)}
              aria-describedby="event-name-error"
            />
            <EventFieldError id="event-name-error" message={errors.name} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-category" required>
              Category
            </Label>
            <DropdownMenuPicker
              name="category"
              defaultValue={values.category}
              required
            >
              <DropdownMenuPickerTrigger
                id="event-category"
                className="w-full"
                aria-invalid={Boolean(errors.category)}
                aria-describedby="event-category-error"
              >
                <DropdownMenuPickerValue placeholder="Choose a category" />
              </DropdownMenuPickerTrigger>
              <DropdownMenuPickerContent>
                {values.category && !categories.includes(values.category) && (
                  <DropdownMenuPickerItem value={values.category}>
                    {values.category}
                  </DropdownMenuPickerItem>
                )}
                {categories.map((category) => (
                  <DropdownMenuPickerItem key={category} value={category}>
                    {category}
                  </DropdownMenuPickerItem>
                ))}
              </DropdownMenuPickerContent>
            </DropdownMenuPicker>
            <EventFieldError
              id="event-category-error"
              message={errors.category}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="event-description" required>
              Description
            </Label>
            <Textarea
              id="event-description"
              name="description"
              rows={4}
              required
              minLength={10}
              defaultValue={values.description}
              placeholder="What is this event about?"
              aria-invalid={Boolean(errors.description)}
              aria-describedby="event-description-error"
            />
            <EventFieldError
              id="event-description-error"
              message={errors.description}
            />
          </div>
          <div className="grid gap-3 md:grid-cols-3 sm:col-span-2">
            <div className="space-y-2">
              <Label htmlFor="event-date" required>
                Date
              </Label>
              <IstDateInput
                id="event-date"
                name="date"
                required
                defaultValue={values.date}
                ariaInvalid={Boolean(errors.date)}
                ariaDescribedBy="event-date-error"
              />
              <EventFieldError id="event-date-error" message={errors.date} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-start" required>
                Start time
              </Label>
              <IstTimeInput
                id="event-start"
                name="startTime"
                required
                defaultValue={values.startTime}
                ariaInvalid={Boolean(errors.startTime)}
                ariaDescribedBy="event-start-error"
              />
              <EventFieldError
                id="event-start-error"
                message={errors.startTime}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-end" required>
                End time
              </Label>
              <IstTimeInput
                id="event-end"
                name="endTime"
                required
                defaultValue={values.endTime}
                ariaInvalid={Boolean(errors.endTime)}
                ariaDescribedBy="event-end-error"
              />
              <EventFieldError id="event-end-error" message={errors.endTime} />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground sm:col-span-2">
            <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
            Event date and time are interpreted in IST.
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Event mode &amp; meeting</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="event-mode" required>
              Event mode
            </Label>
            <DropdownMenuPicker
              name="mode"
              value={mode}
              required
              onValueChange={(next) => {
                if (next === "ONLINE" || next === "OFFLINE") setMode(next);
              }}
            >
              <DropdownMenuPickerTrigger
                id="event-mode"
                className="w-full"
                aria-invalid={Boolean(errors.mode)}
                aria-describedby="event-mode-error"
              >
                <DropdownMenuPickerValue />
              </DropdownMenuPickerTrigger>
              <DropdownMenuPickerContent>
                <DropdownMenuPickerItem value="OFFLINE">
                  In person
                </DropdownMenuPickerItem>
                <DropdownMenuPickerItem value="ONLINE">
                  Online
                </DropdownMenuPickerItem>
              </DropdownMenuPickerContent>
            </DropdownMenuPicker>
            <EventFieldError id="event-mode-error" message={errors.mode} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-meeting-link" required={mode === "ONLINE"}>
              Online meeting link
            </Label>
            <Input
              id="event-meeting-link"
              name="meetingLink"
              type="url"
              required={mode === "ONLINE"}
              defaultValue={values.meetingLink}
              placeholder="https://meet.example.com/..."
              aria-invalid={Boolean(errors.meetingLink)}
              aria-describedby="event-meeting-link-error"
            />
            <EventFieldError
              id="event-meeting-link-error"
              message={errors.meetingLink}
            />
            <p className="text-xs text-muted-foreground">
              Required for online events.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

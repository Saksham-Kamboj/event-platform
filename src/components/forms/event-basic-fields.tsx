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
import type {
  EventFormErrors,
  EventFormValues,
} from "@/components/forms/event-form-types";

type Props = {
  values: EventFormValues;
  errors: EventFormErrors;
};

export function EventBasicFields({ values, errors }: Props) {
  const categories = [
    "Technology",
    "Education",
    "Business",
    "Arts & Culture",
    "Community",
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Event details</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="event-name">Event name</Label>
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
          <Label htmlFor="event-category">Category</Label>
          <DropdownMenuPicker name="category" defaultValue={values.category}>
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
          <Label htmlFor="event-description">Description</Label>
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
        <div className="space-y-2">
          <Label htmlFor="event-date">Date</Label>
          <Input
            id="event-date"
            type="date"
            name="date"
            required
            defaultValue={values.date}
            aria-invalid={Boolean(errors.date)}
            aria-describedby="event-date-error"
          />
          <EventFieldError id="event-date-error" message={errors.date} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="event-mode">Event mode</Label>
          <DropdownMenuPicker name="mode" defaultValue={values.mode}>
            <DropdownMenuPickerTrigger
              id="event-mode"
              className="w-full"
              aria-invalid={Boolean(errors.mode)}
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
        </div>
        <div className="space-y-2">
          <Label htmlFor="event-start">Start time</Label>
          <Input
            id="event-start"
            type="time"
            name="startTime"
            required
            defaultValue={values.startTime}
            aria-invalid={Boolean(errors.startTime)}
            aria-describedby="event-start-error"
          />
          <EventFieldError id="event-start-error" message={errors.startTime} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="event-end">End time</Label>
          <Input
            id="event-end"
            type="time"
            name="endTime"
            required
            defaultValue={values.endTime}
            aria-invalid={Boolean(errors.endTime)}
            aria-describedby="event-end-error"
          />
          <EventFieldError id="event-end-error" message={errors.endTime} />
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground sm:col-span-2">
          <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
          Event date and time are interpreted in IST.
        </div>
      </CardContent>
    </Card>
  );
}

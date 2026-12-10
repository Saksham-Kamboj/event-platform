import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EventFieldError } from "@/components/forms/event-field-error";
import type {
  EventFormErrors,
  EventFormValues,
} from "@/components/forms/event-form-types";

type Props = {
  values: EventFormValues;
  errors: EventFormErrors;
};

/** Renders the event contact fields component. */
export function EventContactFields({ values, errors }: Readonly<Props>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Location and organizer</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="event-venue">Venue / location</Label>
          <Input
            id="event-venue"
            name="venue"
            defaultValue={values.venue}
            placeholder="Venue name and address"
            aria-invalid={Boolean(errors.venue)}
            aria-describedby="event-venue-error"
          />
          <EventFieldError id="event-venue-error" message={errors.venue} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="event-meeting-link">Online meeting link</Label>
          <Input
            id="event-meeting-link"
            name="meetingLink"
            type="url"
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
        <div className="space-y-2">
          <Label htmlFor="event-organizer">Organizer name</Label>
          <Input
            id="event-organizer"
            name="organizerName"
            required
            minLength={2}
            defaultValue={values.organizerName}
            placeholder="Your name"
            aria-invalid={Boolean(errors.organizerName)}
            aria-describedby="event-organizer-error"
          />
          <EventFieldError
            id="event-organizer-error"
            message={errors.organizerName}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="event-email">Contact email</Label>
          <Input
            id="event-email"
            name="contactEmail"
            type="email"
            required
            defaultValue={values.contactEmail}
            placeholder="events@company.com"
            aria-invalid={Boolean(errors.contactEmail)}
            aria-describedby="event-email-error"
          />
          <EventFieldError
            id="event-email-error"
            message={errors.contactEmail}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="event-phone">Contact phone</Label>
          <Input
            id="event-phone"
            name="contactPhone"
            type="tel"
            required
            minLength={7}
            defaultValue={values.contactPhone}
            placeholder="+91 98765 43210"
            aria-invalid={Boolean(errors.contactPhone)}
            aria-describedby="event-phone-error"
          />
          <EventFieldError
            id="event-phone-error"
            message={errors.contactPhone}
          />
        </div>
      </CardContent>
    </Card>
  );
}

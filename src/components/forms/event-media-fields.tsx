import { CloudinaryImageField } from "@/components/forms/cloudinary-image-field";
import type { CloudinaryMediaKind } from "@/components/forms/cloudinary-image-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EventFieldError } from "@/components/forms/event-field-error";
import { IstDateTimeInput } from "@/components/forms/ist-date-time-inputs";
import { EventGalleryField } from "@/components/forms/event-gallery-field";
import type {
  EventFormErrors,
  EventFormValues,
} from "@/components/forms/event-form-types";

type Props = {
  values: EventFormValues;
  errors: EventFormErrors;
  onUploadPending: (kind: CloudinaryMediaKind, pending: boolean) => void;
};

/** Renders the event media fields component. */
export function EventMediaFields({
  values,
  errors,
  onUploadPending,
}: Readonly<Props>) {
  const registrationCount = values.registrationCount ?? 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Registration and media</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="event-max" required>
            Maximum registrations
          </Label>
          <Input
            id="event-max"
            name="maxRegistrations"
            type="number"
            required
            min={Math.max(1, registrationCount)}
            max={1_000_000}
            step="1"
            defaultValue={values.maxRegistrations}
            placeholder="e.g. 200"
            aria-invalid={Boolean(errors.maxRegistrations)}
            aria-describedby="event-max-error"
          />
          <EventFieldError
            id="event-max-error"
            message={errors.maxRegistrations}
          />
          <p className="text-xs text-muted-foreground">
            Required positive whole number for the event-wide registration
            limit.
            {registrationCount > 0
              ? ` Must be at least ${registrationCount} (registrations already received).`
              : ""}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="registration-start" required>
            Registration opens
          </Label>
          <IstDateTimeInput
            id="registration-start"
            name="registrationStart"
            required
            defaultValue={values.registrationStart}
            ariaInvalid={Boolean(errors.registrationStart)}
            ariaDescribedBy="registration-start-error"
          />
          <EventFieldError
            id="registration-start-error"
            message={errors.registrationStart}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="registration-end" required>
            Registration closes
          </Label>
          <IstDateTimeInput
            id="registration-end"
            name="registrationEnd"
            required
            defaultValue={values.registrationEnd}
            ariaInvalid={Boolean(errors.registrationEnd)}
            ariaDescribedBy="registration-end-error"
          />
          <EventFieldError
            id="registration-end-error"
            message={errors.registrationEnd}
          />
        </div>
        <p className="text-xs text-muted-foreground sm:col-span-2">
          Registration opening and closing dates and times are required and
          interpreted in IST. Closing must be after opening.
        </p>
        <CloudinaryImageField
          kind="banner"
          label="Event banner"
          initialUrl={values.bannerUrl}
          fieldError={errors.bannerUrl}
          onPendingChange={onUploadPending}
        />
        <CloudinaryImageField
          kind="logo"
          label="Event logo"
          initialUrl={values.logoUrl}
          fieldError={errors.logoUrl}
          onPendingChange={onUploadPending}
        />
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="promotional-video-url">Promotional video link</Label>
          <Input
            id="promotional-video-url"
            name="promotionalVideoUrl"
            type="url"
            defaultValue={values.promotionalVideoUrl}
            placeholder="https://youtube.com/watch?v=..."
            aria-invalid={Boolean(errors.promotionalVideoUrl)}
            aria-describedby="promotional-video-url-error"
          />
          <EventFieldError
            id="promotional-video-url-error"
            message={errors.promotionalVideoUrl}
          />
          <p className="text-xs text-muted-foreground">
            Add an optional HTTPS or HTTP link to your event promo.
          </p>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <EventGalleryField
            initialImages={values.galleryImages}
            onPendingChange={onUploadPending}
          />
          <EventFieldError
            id="gallery-images-error"
            message={errors.galleryImages}
          />
        </div>
        <p className="text-xs text-muted-foreground sm:col-span-2">
          Images upload securely to the organization&apos;s Cloudinary folder.
        </p>
      </CardContent>
    </Card>
  );
}

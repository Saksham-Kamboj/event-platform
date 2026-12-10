"use client";

import { useRef, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useEventSetupProgress } from "@/components/dashboard/event-setup-progress-provider";
import { createEvent, updateEvent } from "@/server/actions/events";
import { EventBasicFields } from "@/components/forms/event-basic-fields";
import { EventMediaFields } from "@/components/forms/event-media-fields";
import {
  EventSetupFlow,
  EventSetupFooter,
} from "@/components/forms/event-setup-flow";
import type { CloudinaryMediaKind } from "@/components/forms/cloudinary-image-field";
import {
  emptyEventFormValues,
  type EventFormErrors,
  type EventFormValues,
} from "@/components/forms/event-form-types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { eventMediaSchema, eventSchema } from "@/lib/validations/event";
import { collectFieldErrors } from "@/lib/validations/errors";
import { routes } from "@/lib/routes";

type Props = {
  eventId?: string;
  initialValues?: EventFormValues;
  editStep?: "details" | "media";
};

const detailsFieldKeys = new Set([
  "name",
  "category",
  "description",
  "date",
  "startTime",
  "endTime",
  "mode",
  "meetingLink",
]);

/** Renders the event form component. */
export function EventForm({
  eventId,
  initialValues,
  editStep,
}: Readonly<Props>) {
  const router = useRouter();
  const setupProgress = useEventSetupProgress();
  const [errors, setErrors] = useState<EventFormErrors>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [mediaPending, setMediaPending] = useState(false);
  const activeUploads = useRef(new Set<CloudinaryMediaKind>());
  const values = initialValues ?? emptyEventFormValues;
  const isEditing = Boolean(eventId);
  const step = editStep ?? "details";

  /** Handles upload pending. */
  function onUploadPending(kind: CloudinaryMediaKind, isPending: boolean) {
    if (isPending) activeUploads.current.add(kind);
    else activeUploads.current.delete(kind);
    setMediaPending(activeUploads.current.size > 0);
  }

  /** Returns the form values value or record to its caller. */
  function getFormValues(form: HTMLFormElement) {
    const formData = new FormData(form);
    return {
      ...Object.fromEntries(formData.entries()),
      galleryImages: formData.getAll("galleryImages"),
    };
  }

  /** Handles submit. */
  async function submit(form: SubmitEvent<HTMLFormElement>) {
    form.preventDefault();
    setError("");
    if (mediaPending) {
      toast.error("Wait for image uploads to finish before saving.");
      return;
    }

    const schema = step === "media" ? eventMediaSchema : eventSchema;
    const parsed = schema.safeParse(getFormValues(form.currentTarget));
    if (!parsed.success) {
      const nextErrors = collectFieldErrors(parsed.error.issues);
      setErrors(nextErrors);
      if (step === "media") {
        const hiddenDetailError = Object.entries(nextErrors).find(([key]) =>
          detailsFieldKeys.has(key),
        )?.[1];
        if (hiddenDetailError) {
          setError(hiddenDetailError);
        }
      }
      toast.error("Please check the highlighted fields.");
      return;
    }

    const registrationCount = values.registrationCount ?? 0;
    if (
      step === "media" &&
      parsed.data.maxRegistrations !== undefined &&
      parsed.data.maxRegistrations < registrationCount
    ) {
      const message =
        "Maximum registrations cannot be lower than registrations already received";
      setErrors({ maxRegistrations: message });
      toast.error(message);
      return;
    }

    setErrors({});
    setPending(true);
    try {
      const result = eventId
        ? await updateEvent(eventId, parsed.data, editStep ?? "details")
        : await createEvent(parsed.data);

      if (!result.ok) {
        setError(result.error);
        if ("fieldErrors" in result && result.fieldErrors) {
          setErrors(result.fieldErrors);
        }
        toast.error(result.error);
        return;
      }

      if (eventId) {
        setupProgress?.completeStep(editStep ?? "details");
        toast.success(
          editStep === "media" ? "Event media saved" : "Event details saved",
        );
      } else {
        toast.success("Event created");
        router.push(routes.dashboard.events.section(result.data.id, "media"));
      }
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Could not save event. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setPending(false);
    }
  }

  let submitLabel = "Continue to media";
  if (pending && isEditing) submitLabel = "Saving…";
  else if (pending) submitLabel = "Creating…";
  else if (isEditing) submitLabel = `Save ${editStep ?? "event"}`;

  return (
    <form
      onSubmit={submit}
      noValidate
      onChange={() => {
        setError("");
        setErrors({});
      }}
      className="space-y-4"
    >
      {!isEditing && <EventSetupFlow currentStep={step} />}
      <div hidden={step !== "details"} className="space-y-4">
        <EventBasicFields values={values} errors={errors} />
        <input type="hidden" name="venue" value={values.venue} />
        <input
          type="hidden"
          name="organizerName"
          value={values.organizerName}
        />
        <input type="hidden" name="contactEmail" value={values.contactEmail} />
        <input type="hidden" name="contactPhone" value={values.contactPhone} />
      </div>
      {isEditing && (
        <div hidden={step !== "media"} className="space-y-4">
          <EventMediaFields
            values={values}
            errors={errors}
            onUploadPending={onUploadPending}
          />
        </div>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {isEditing && eventId && editStep ? (
        <EventSetupFooter
          eventId={eventId}
          currentStep={editStep}
          actions={
            <>
              <Button variant="outline" asChild>
                <Link
                  href={routes.dashboard.events.section(eventId, "overview")}
                >
                  Cancel
                </Link>
              </Button>
              <Button type="submit" loading={pending} disabled={mediaPending}>
                {submitLabel}
              </Button>
            </>
          }
        />
      ) : (
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" asChild>
            <Link href={routes.dashboard.home}>Cancel</Link>
          </Button>
          <Button type="submit" loading={pending}>
            {submitLabel}
          </Button>
        </div>
      )}
    </form>
  );
}

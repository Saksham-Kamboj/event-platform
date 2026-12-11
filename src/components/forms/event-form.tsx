"use client";

import { useRef, useState, type SubmitEvent } from "react";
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

/** Extracts form values including multi-value gallery image entries. */
function getFormValues(form: HTMLFormElement) {
  const formData = new FormData(form);
  return {
    ...Object.fromEntries(formData.entries()),
    galleryImages: formData.getAll("galleryImages"),
  };
}

function getHiddenDetailError(
  step: "details" | "media" | undefined,
  nextErrors: Record<string, string>,
  detailsFieldKeys: Set<string>,
) {
  if (step !== "media") return undefined;
  return Object.entries(nextErrors).find(([key]) =>
    detailsFieldKeys.has(key),
  )?.[1];
}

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

function validateEventSubmission(
  step: "details" | "media" | undefined,
  form: HTMLFormElement,
  registrationCount: number,
):
  | { ok: true; data: ReturnType<typeof eventSchema.parse> }
  | {
      ok: false;
      errors: EventFormErrors;
      bannerError?: string;
      toastMessage: string;
    } {
  const schema = step === "media" ? eventMediaSchema : eventSchema;
  const parsed = schema.safeParse(getFormValues(form));
  if (!parsed.success) {
    const errors = collectFieldErrors(parsed.error.issues);
    return {
      ok: false,
      errors,
      bannerError: getHiddenDetailError(step, errors, detailsFieldKeys),
      toastMessage: "Please check the highlighted fields.",
    };
  }

  const exceedsExistingSignups =
    step === "media" &&
    parsed.data.maxRegistrations !== undefined &&
    parsed.data.maxRegistrations < registrationCount;
  if (exceedsExistingSignups) {
    const message =
      "Maximum registrations cannot be lower than registrations already received";
    return {
      ok: false,
      errors: { maxRegistrations: message },
      toastMessage: message,
    };
  }

  return { ok: true, data: parsed.data };
}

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

  /** Handles submit. */
  async function submit(form: SubmitEvent<HTMLFormElement>) {
    form.preventDefault();
    setError("");
    if (mediaPending) {
      toast.error("Wait for image uploads to finish before saving.");
      return;
    }

    const validation = validateEventSubmission(
      step,
      form.currentTarget,
      values.registrationCount ?? 0,
    );
    if (!validation.ok) {
      setErrors(validation.errors);
      if (validation.bannerError) setError(validation.bannerError);
      toast.error(validation.toastMessage);
      return;
    }

    setErrors({});
    setPending(true);
    try {
      const result = eventId
        ? await updateEvent(eventId, validation.data, editStep ?? "details")
        : await createEvent(validation.data);

      if (!result.ok) {
        setError(result.error);
        if ("fieldErrors" in result && result.fieldErrors) {
          setErrors(result.fieldErrors as EventFormErrors);
        }
        toast.error(result.error);
        return;
      }

      if (!eventId) {
        toast.success("Event created");
        router.push(routes.dashboard.events.section(result.data.id, "media"));
        return;
      }

      setupProgress?.completeStep(editStep ?? "details");
      toast.success(
        editStep === "media" ? "Event media saved" : "Event details saved",
      );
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
            <Button type="submit" loading={pending} disabled={mediaPending}>
              {submitLabel}
            </Button>
          }
        />
      ) : (
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="submit" loading={pending}>
            {submitLabel}
          </Button>
        </div>
      )}
    </form>
  );
}

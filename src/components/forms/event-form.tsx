"use client";

import { useRef, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createEvent, updateEvent } from "@/server/actions/events";
import { EventBasicFields } from "@/components/forms/event-basic-fields";
import { EventMediaFields } from "@/components/forms/event-media-fields";
import { EventSetupFlow, EventSetupFooter } from "@/components/forms/event-setup-flow";
import type { CloudinaryMediaKind } from "@/components/forms/cloudinary-image-field";
import {
  emptyEventFormValues,
  type EventFormErrors,
  type EventFormValues,
} from "@/components/forms/event-form-types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { eventSchema } from "@/lib/validations/event";
import { routes } from "@/lib/routes";

type Props = {
  eventId?: string;
  initialValues?: EventFormValues;
  editStep?: "details" | "media";
};

/** Renders the event form component. */
export function EventForm({
  eventId,
  initialValues,
  editStep,
}: Readonly<Props>) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<EventFormErrors>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [mediaPending, setMediaPending] = useState(false);
  const [step, setStep] = useState<"details" | "media">(editStep ?? "details");
  const activeUploads = useRef(new Set<CloudinaryMediaKind>());
  const values = initialValues ?? emptyEventFormValues;
  const isEditing = Boolean(eventId);
  const detailFields = new Set([
    "name",
    "description",
    "category",
    "date",
    "startTime",
    "endTime",
    "mode",
    "venue",
    "meetingLink",
    "organizerName",
    "contactEmail",
    "contactPhone",
  ]);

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

  /** Returns the field errors value or record to its caller. */
  function getFieldErrors(
    issues: { path: readonly unknown[]; message: string }[],
  ) {
    const fieldErrors: EventFormErrors = {};
    for (const issue of issues) {
      const field = issue.path[0];
      if (typeof field === "string" && !fieldErrors[field]) {
        fieldErrors[field] = issue.message;
      }
    }
    return fieldErrors;
  }

  /** Validates the current step before advancing to event media fields. */
  function continueToMedia() {
    const form = formRef.current;
    if (!form) return;

    const parsed = eventSchema.safeParse(getFormValues(form));
    if (!parsed.success) {
      const fieldErrors = getFieldErrors(parsed.error.issues);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).some((field) => detailFields.has(field))) {
        toast.error("Please check the event details before continuing.");
        return;
      }
    } else {
      setErrors({});
    }

    setStep("media");
  }

  /** Handles submit. */
  async function submit(form: SubmitEvent<HTMLFormElement>) {
    form.preventDefault();
    setError("");
    if (mediaPending) {
      toast.error("Wait for image uploads to finish before saving.");
      return;
    }

    const parsed = eventSchema.safeParse(getFormValues(form.currentTarget));
    if (!parsed.success) {
      const fieldErrors = getFieldErrors(parsed.error.issues);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).some((field) => detailFields.has(field))) {
        setStep("details");
      }
      toast.error("Please check the highlighted fields.");
      return;
    }

    setErrors({});
    setPending(true);
    try {
      const result = eventId
        ? await updateEvent(eventId, parsed.data)
        : await createEvent(parsed.data);

      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      if (eventId) {
        toast.success("Event details saved");
      } else {
        toast.success("Event created");
        router.push(routes.dashboard.events.section(result.data.id, "tickets"));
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

  let submitLabel = "Create event";
  if (pending && isEditing) submitLabel = "Saving…";
  else if (pending) submitLabel = "Creating…";
  else if (isEditing) submitLabel = `Save ${editStep ?? "event"}`;

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="space-y-4">
      {!isEditing && <EventSetupFlow currentStep={step} />}
      <div hidden={step !== "details"} className="space-y-4">
        <EventBasicFields values={values} errors={errors} />
        <input type="hidden" name="venue" value={values.venue} />
        <input type="hidden" name="organizerName" value={values.organizerName} />
        <input type="hidden" name="contactEmail" value={values.contactEmail} />
        <input type="hidden" name="contactPhone" value={values.contactPhone} />
      </div>
      <div hidden={step !== "media"} className="space-y-4">
        <EventMediaFields
          values={values}
          errors={errors}
          onUploadPending={onUploadPending}
        />
      </div>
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
            <Link
              href={
                eventId
                  ? routes.dashboard.events.section(eventId, "overview")
                  : routes.dashboard.home
              }
            >
              Cancel
            </Link>
          </Button>
          {!isEditing && step === "media" && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep("details")}
              disabled={pending}
            >
              Back to details
            </Button>
          )}
          {!isEditing && step === "details" ? (
            <Button type="button" onClick={continueToMedia}>
              Continue to media
            </Button>
          ) : (
            <Button type="submit" loading={pending} disabled={mediaPending}>
              {submitLabel}
            </Button>
          )}
        </div>
      )}
    </form>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { BackIconLink } from "@/components/dashboard/back-icon-link";
import type { CloudinaryMediaKind } from "@/components/forms/cloudinary-image-field";
import { LandingPageAppearance } from "@/components/landing/landing-page-appearance";
import { LandingPagePreview } from "@/components/landing/landing-page-preview";
import { LandingPageSectionEditor } from "@/components/landing/landing-page-section-editor";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { saveLandingPage } from "@/server/actions/landing-pages";
import { routes } from "@/lib/routes";
import {
  landingPageSchema,
  type LandingEventData,
  type LandingPageData,
} from "@/lib/validations/landing-page";
import type { RegistrationField } from "@/lib/validations/registration-form";

type Ticket = {
  id: string;
  name: string;
  description: string;
  remaining: number;
};

type Props = {
  eventId: string;
  event: LandingEventData;
  initialPage: LandingPageData;
  tickets: Ticket[];
  fields: RegistrationField[];
};

/** Renders the landing page builder component. */
export function LandingPageBuilder({
  eventId,
  event,
  initialPage,
  tickets,
  fields,
}: Readonly<Props>) {
  const [page, setPage] = useState(initialPage);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);

  /** Updates the page record using the supplied values. */
  function updatePage(updatedPage: LandingPageData) {
    setPage(updatedPage);
    setErrors({});
    setSaveError("");
  }

  /** Updates the sections record using the supplied values. */
  function updateSections(sections: LandingPageData["sections"]) {
    updatePage({ ...page, sections });
  }

  /** Handles upload pending. */
  function onUploadPending(_kind: CloudinaryMediaKind, pending: boolean) {
    setPendingUploads((count) => Math.max(0, count + (pending ? 1 : -1)));
  }

  /** Validates and saves the save data. */
  async function save() {
    setSaveError("");
    const parsed = landingPageSchema.safeParse(page);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".");
        if (path && !fieldErrors[path]) fieldErrors[path] = issue.message;
      }
      setErrors(fieldErrors);
      toast.error("Please fix the highlighted landing page fields.");
      return;
    }

    setSaving(true);
    try {
      const result = await saveLandingPage(eventId, parsed.data);
      if (!result.ok) {
        setSaveError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success("Landing page saved");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not save the landing page.";
      setSaveError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BackIconLink
              href={routes.dashboard.events.section(eventId, "overview")}
              label={`Back to ${event.name}`}
            />
            <h1 className="text-3xl font-bold">Landing page builder</h1>
          </div>
          <LandingPagePreview
            event={event}
            landingPage={page}
            tickets={tickets}
            fields={fields}
          />
        </div>
        <p className="mt-1 text-muted-foreground">
          Customize the public event page and preview it as you edit.
        </p>
      </div>
      <LandingPageAppearance
        page={page}
        errors={errors}
        onChange={updatePage}
        onUploadPending={onUploadPending}
      />
      <LandingPageSectionEditor
        sections={page.sections}
        errors={errors}
        onChange={updateSections}
        onUploadPending={onUploadPending}
      />
      {saveError && (
        <Alert variant="destructive">
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Button asChild variant="outline">
          <Link href={routes.dashboard.events.section(eventId, "overview")}>
            Cancel
          </Link>
        </Button>
        <Button
          type="button"
          loading={saving}
          disabled={saving || pendingUploads > 0}
          onClick={save}
        >
          Save landing page
        </Button>
      </div>
    </div>
  );
}

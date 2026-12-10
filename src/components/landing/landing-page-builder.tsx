"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useEventSetupProgress } from "@/components/dashboard/event-setup-progress-provider";
import { EventStepHeader } from "@/components/dashboard/event-step-header";
import { EventSetupFooter } from "@/components/forms/event-setup-flow";
import type { CloudinaryMediaKind } from "@/components/forms/cloudinary-image-field";
import { LandingPageAppearance } from "@/components/landing/landing-page-appearance";
import { LandingPagePreview } from "@/components/landing/landing-page-preview";
import { LandingPageSectionEditor } from "@/components/landing/landing-page-section-editor";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { saveLandingPage } from "@/server/actions/landing-pages";
import { routes } from "@/lib/routes";
import { createDefaultLandingSection } from "@/lib/landing-page-defaults";
import {
  createLandingPageSaveSchema,
  landingSectionLabels,
  landingSectionTypes,
  type LandingEventData,
  type LandingPageData,
} from "@/lib/validations/landing-page";
import { collectFieldErrors } from "@/lib/validations/errors";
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
  const setupProgress = useEventSetupProgress();
  const [page, setPage] = useState<LandingPageData>(() => {
    const filtered = initialPage.sections
      .filter((section) => section.type !== "schedule")
      .map((section) =>
        section.type === "contact" &&
        (!section.data.title || section.data.title === "Contact information")
          ? {
              ...section,
              data: { ...section.data, title: landingSectionLabels.contact },
            }
          : section,
      );
    const baseSections = filtered.length ? filtered : initialPage.sections;
    const hasContact = baseSections.some(
      (section) => section.type === "contact",
    );
    return {
      ...initialPage,
      sections: hasContact
        ? baseSections
        : [createDefaultLandingSection("contact"), ...baseSections],
    };
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [addSectionOpen, setAddSectionOpen] = useState(false);

  const availableSectionTypes = landingSectionTypes.filter(
    (type) =>
      type !== "schedule" &&
      type !== "contact" &&
      !page.sections.some((section) => section.type === type),
  );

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
    if (pendingUploads > 0) {
      toast.error("Wait for image uploads to finish before saving.");
      return;
    }

    const parsed = createLandingPageSaveSchema(event.mode).safeParse(page);
    if (!parsed.success) {
      setErrors(
        collectFieldErrors(parsed.error.issues, {
          fullPath: true,
          fallbackKey: "sections",
        }),
      );
      toast.error("Please fix the highlighted landing page fields.");
      return;
    }

    setSaving(true);
    try {
      const result = await saveLandingPage(eventId, parsed.data);
      if (!result.ok) {
        setSaveError(result.error);
        if ("fieldErrors" in result && result.fieldErrors) {
          setErrors(result.fieldErrors);
        }
        toast.error(result.error);
        return;
      }

      setupProgress?.completeStep("landing");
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
      <EventStepHeader
        backHref={routes.dashboard.events.section(eventId, "overview")}
        backLabel={`Back to ${event.name}`}
        title="Landing page builder"
        description="Customize the public event page and preview it as you edit."
        actions={
          <>
            <LandingPagePreview
              event={event}
              landingPage={page}
              tickets={tickets}
              fields={fields}
            />
            <Button
              type="button"
              disabled={availableSectionTypes.length === 0}
              onClick={() => setAddSectionOpen(true)}
            >
              Add section
            </Button>
          </>
        }
      />
      <LandingPageAppearance
        page={page}
        errors={errors}
        onChange={updatePage}
      />
      <LandingPageSectionEditor
        eventMode={event.mode}
        sections={page.sections}
        availableTypes={availableSectionTypes}
        addDialogOpen={addSectionOpen}
        onAddDialogOpenChange={setAddSectionOpen}
        errors={errors}
        onChange={updateSections}
        onUploadPending={onUploadPending}
      />
      {saveError && (
        <Alert variant="destructive">
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      )}
      <EventSetupFooter
        eventId={eventId}
        currentStep="landing"
        actions={
          <>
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
          </>
        }
      />
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LandingPageRenderer } from "@/components/landing/landing-page-renderer";
import type {
  LandingEventData,
  LandingPageData,
} from "@/lib/validations/landing-page";

type Props = {
  event: LandingEventData;
  landingPage: LandingPageData;
};

export function LandingPagePreview({ event, landingPage }: Props) {
  const [fullPagePreviewOpen, setFullPagePreviewOpen] = useState(false);

  useEffect(() => {
    if (!fullPagePreviewOpen) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setFullPagePreviewOpen(false);
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [fullPagePreviewOpen]);

  return (
    <>
      <Card className="overflow-hidden">
        <CardHeader className="gap-3">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Live preview</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFullPagePreviewOpen(true)}
            >
              <Eye aria-hidden="true" />
              Full page preview
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            See how the page will look when published.
          </p>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="max-h-[80vh] overflow-y-auto rounded-lg border border-border">
            <LandingPageRenderer
              event={event}
              landingPage={landingPage}
              preview
              registrationPanel={<RegistrationPreview />}
            />
          </div>
        </CardContent>
      </Card>
      {fullPagePreviewOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Full page preview"
            className="fixed inset-0 z-100 flex flex-col bg-background"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
              <div>
                <h2 className="font-semibold">Full page preview</h2>
                <p className="text-sm text-muted-foreground">
                  Showing your current edits. Save the page to keep your
                  changes.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Close full page preview"
                onClick={() => setFullPagePreviewOpen(false)}
              >
                <X aria-hidden="true" />
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <LandingPageRenderer
                event={event}
                landingPage={landingPage}
                registrationPanel={<RegistrationPreview />}
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function RegistrationPreview() {
  return (
    <aside id="register" className="h-fit">
      <Card>
        <CardHeader>
          <CardTitle>Registration preview</CardTitle>
          <p className="text-sm text-muted-foreground">
            Attendees can register from this area.
          </p>
        </CardHeader>
        <CardContent>
          <Button type="button" disabled className="w-full">
            Register for free
          </Button>
        </CardContent>
      </Card>
    </aside>
  );
}

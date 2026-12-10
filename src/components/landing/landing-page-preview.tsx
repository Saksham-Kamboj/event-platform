"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { LandingPageRenderer } from "@/components/landing/landing-page-renderer";
import type {
  LandingEventData,
  LandingPageData,
} from "@/lib/validations/landing-page";

type Props = {
  event: LandingEventData;
  landingPage: LandingPageData;
};

/** Renders the landing page preview component. */
export function LandingPagePreview({ event, landingPage }: Readonly<Props>) {
  const [fullPagePreviewOpen, setFullPagePreviewOpen] = useState(false);

  return (
    <Dialog open={fullPagePreviewOpen} onOpenChange={setFullPagePreviewOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <Eye aria-hidden="true" />
          Preview
        </Button>
      </DialogTrigger>
      <DialogContent className="top-0 left-0 flex h-svh max-h-svh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0">
        <DialogHeader className="shrink-0 border-b border-border px-4 py-3 pr-14">
          <DialogTitle>Full page preview</DialogTitle>
          <DialogDescription>
            Showing your current edits. Save the page to keep your changes.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <LandingPageRenderer
            event={event}
            landingPage={landingPage}
            registrationPanel={<RegistrationPreview />}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Renders the registration preview component. */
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

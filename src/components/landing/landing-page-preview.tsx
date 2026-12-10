"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RegistrationForm } from "@/components/forms/registration-form";
import { LandingPageRenderer } from "@/components/landing/landing-page-renderer";
import type {
  LandingEventData,
  LandingPageData,
} from "@/lib/validations/landing-page";
import type { RegistrationField } from "@/lib/validations/registration-form";

type Ticket = {
  id: string;
  name: string;
  description: string;
  remaining: number;
};

type Props = {
  event: LandingEventData;
  landingPage: LandingPageData;
  tickets: Ticket[];
  fields: RegistrationField[];
};

/** Renders the landing page preview component. */
export function LandingPagePreview({
  event,
  landingPage,
  tickets,
  fields,
}: Readonly<Props>) {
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
            registrationPanel={
              <RegistrationPreview
                eventName={event.name}
                tickets={tickets}
                fields={fields}
              />
            }
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Renders the registration preview component. */
function RegistrationPreview({
  eventName,
  tickets,
  fields,
}: Readonly<{
  eventName: string;
  tickets: Ticket[];
  fields: RegistrationField[];
}>) {
  return (
    <aside id="register" className="h-fit lg:sticky lg:top-6">
      <Card className="[--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
        <CardHeader className="gap-1.5 border-b">
          <CardTitle className="text-lg">Register for free</CardTitle>
          <CardDescription>Save your spot at {eventName}.</CardDescription>
        </CardHeader>
        <CardContent className="pt-1">
          <RegistrationForm slug="" tickets={tickets} fields={fields} preview />
        </CardContent>
      </Card>
    </aside>
  );
}

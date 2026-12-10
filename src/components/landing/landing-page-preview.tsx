"use client";

import { useState } from "react";
import { Eye, X } from "lucide-react";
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
  DialogClose,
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
      <DialogContent
        showCloseButton={false}
        className="top-0 left-0 flex h-svh max-h-svh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0"
      >
        <DialogHeader className="shrink-0 flex-row items-center justify-between gap-3 border-b border-border px-4 py-2 text-left">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
            <DialogTitle className="text-sm font-semibold">
              Full page preview
            </DialogTitle>
            <DialogDescription className="text-xs">
              Showing your current edits. Save the page to keep your changes.
            </DialogDescription>
          </div>
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="shrink-0"
              aria-label="Close preview"
            >
              <X aria-hidden="true" />
            </Button>
          </DialogClose>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <LandingPageRenderer
            event={event}
            landingPage={landingPage}
            preview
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
    <aside
      id="register"
      className="mt-4 space-y-4 border-t border-border pt-8"
    >
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight">
          Registration form
        </h2>
        <p className="text-sm text-muted-foreground">
          Preview of the attendee signup form. Attendees can fill out your
          custom fields and select a ticket category here—on the published
          event page, this form appears beside the event details.
        </p>
      </div>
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

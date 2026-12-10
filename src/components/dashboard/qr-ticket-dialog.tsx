"use client";

import Image from "next/image";
import Link from "next/link";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Props = {
  registrationCode: string;
  qrCode: string;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string;
  eventName: string;
  eventSchedule?: string;
  eventLocation?: string;
  ticketCategory: string;
  registeredAt: string;
  detailsHref: string;
};

/** Renders the qr ticket dialog component. */
export function QrTicketDialog({
  registrationCode,
  qrCode,
  attendeeName,
  attendeeEmail,
  attendeePhone,
  eventName,
  eventSchedule,
  eventLocation,
  ticketCategory,
  registeredAt,
  detailsHref,
}: Readonly<Props>) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-auto p-0.5"
          aria-label={`View QR ticket for ${attendeeName} (${registrationCode})`}
          title={`View QR ticket · ${registrationCode}`}
        >
          <Image
            src={qrCode}
            width={28}
            height={28}
            alt={`QR code for ${registrationCode}`}
            unoptimized
            className="size-7 rounded-md object-contain"
          />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <DialogTitle>{attendeeName}</DialogTitle>
            <Badge variant="secondary">{ticketCategory}</Badge>
          </div>
          <DialogDescription>
            {eventName}
            {eventSchedule ? ` · ${eventSchedule}` : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex flex-col items-center gap-2 rounded-md border bg-muted/40 p-3 text-center">
            <Image
              src={qrCode}
              width={180}
              height={180}
              alt={`QR ticket for ${registrationCode}`}
              unoptimized
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Ticket number
              </p>
              <p className="font-mono text-base font-bold">
                {registrationCode}
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-md border p-3 text-xs">
            <div>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="break-all font-medium">{attendeeEmail}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Phone</dt>
              <dd className="font-medium">{attendeePhone}</dd>
            </div>
            {eventLocation && (
              <div className="col-span-2">
                <dt className="text-muted-foreground">Location</dt>
                <dd className="wrap-break-word font-medium">{eventLocation}</dd>
              </div>
            )}
            <div className="col-span-2">
              <dt className="text-muted-foreground">Registered on</dt>
              <dd className="font-medium">{registeredAt}</dd>
            </div>
          </dl>
        </div>
        <DialogFooter>
          <Button asChild variant="outline" size="sm">
            <a href={qrCode} download={`ticket-${registrationCode}.png`}>
              <Download aria-hidden="true" />
              Download QR
            </a>
          </Button>
          <Button asChild size="sm">
            <Link href={detailsHref}>Full details</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

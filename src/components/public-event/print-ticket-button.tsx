"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Renders the print ticket button component. */
export function PrintTicketButton() {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => window.print()}
    >
      <Printer aria-hidden="true" />
      Print ticket
    </Button>
  );
}

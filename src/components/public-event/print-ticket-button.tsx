"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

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

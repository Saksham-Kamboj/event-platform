"use client";

import { useState, useTransition } from "react";
import { Power } from "lucide-react";
import { toast } from "sonner";
import { setOrganizationStatus } from "@/server/actions/admin";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

/** Renders the organization status menu item component. */
export function OrganizationStatusMenuItem({
  organizationId,
  isActive: initialIsActive,
}: {
  organizationId: string;
  isActive: boolean;
}) {
  const [isActive, setIsActive] = useState(initialIsActive);
  const [pending, startTransition] = useTransition();

  /** Handles status. */
  function toggleStatus() {
    startTransition(async () => {
      try {
        const result = await setOrganizationStatus({
          organizationId,
          isActive: !isActive,
        });
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        setIsActive(result.data.isActive);
      } catch {
        toast.error("Could not update the organization. Please try again.");
      }
    });
  }

  return (
    <DropdownMenuItem disabled={pending} onSelect={toggleStatus}>
      <Power aria-hidden="true" />
      {pending ? "Saving…" : isActive ? "Deactivate access" : "Activate access"}
    </DropdownMenuItem>
  );
}

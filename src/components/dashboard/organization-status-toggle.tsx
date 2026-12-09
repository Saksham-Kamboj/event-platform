"use client";

import { useState, useTransition } from "react";
import { setOrganizationStatus } from "@/server/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Props = {
  organizationId: string;
  organizationName: string;
  isActive: boolean;
};

export function OrganizationStatusToggle({
  organizationId,
  organizationName,
  isActive: initialIsActive,
}: Props) {
  const [isActive, setIsActive] = useState(initialIsActive);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function toggleStatus() {
    setError("");
    startTransition(async () => {
      try {
        const result = await setOrganizationStatus({
          organizationId,
          isActive: !isActive,
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setIsActive(result.data.isActive);
      } catch {
        setError("Could not update the organization. Please try again.");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant={isActive ? "success" : "secondary"}>
        {isActive ? "Active" : "Inactive"}
      </Badge>
      <Button
        type="button"
        size="sm"
        variant={isActive ? "outline" : "default"}
        disabled={pending}
        onClick={toggleStatus}
        aria-label={`${isActive ? "Deactivate" : "Activate"} ${organizationName}`}
      >
        {pending ? "Saving…" : isActive ? "Deactivate" : "Activate"}
      </Button>
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}

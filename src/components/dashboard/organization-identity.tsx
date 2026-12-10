"use client";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

/** Renders the organization identity component. */
export function OrganizationIdentity({
  name,
  email,
  logoUrl,
  density = "default",
  className,
}: Readonly<{
  name: string;
  email: string;
  logoUrl?: string | null;
  density?: "default" | "compact";
  className?: string;
}>) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div
      className={cn(
        "flex items-center",
        density === "compact" ? "min-w-0 gap-2" : "min-w-48 gap-3",
        className,
      )}
    >
      <Avatar
        className={cn(
          "shrink-0 border border-border",
          density === "compact" ? "size-8" : "size-9",
        )}
      >
        <AvatarImage src={logoUrl ?? undefined} alt={`${name} logo`} />
        <AvatarFallback>{initials || "ORG"}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="truncate text-xs text-muted-foreground">{email}</p>
      </div>
    </div>
  );
}

"use client";

import type { ReactNode } from "react";
import { Copy, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Renders the table row actions component. */
export function TableRowActions({
  rowId,
  children,
}: Readonly<{
  rowId: string;
  children: ReactNode;
}>) {
  /** Copies the row identifier to the clipboard and reports the result. */
  async function copyRowId() {
    try {
      await navigator.clipboard.writeText(rowId);
      toast.success("Row ID copied");
    } catch {
      toast.error("Could not copy row ID");
    }
  }

  const hasCustomActions =
    children !== null && children !== undefined && children !== false;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label="Open row actions"
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem onSelect={copyRowId}>
          <Copy aria-hidden="true" />
          Copy row ID
        </DropdownMenuItem>
        {hasCustomActions && (
          <>
            <DropdownMenuSeparator />
            {children}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

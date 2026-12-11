"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Popover } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { cn, parseDisplayDateToIso } from "@/lib/utils";

type Props = {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  className?: string;
};

function toLocalDate(value: string) {
  const isoDate = parseDisplayDateToIso(value);
  if (!isoDate) return undefined;
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(date: Date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = String(date.getFullYear()).padStart(4, "0");
  return `${day}-${month}-${year}`;
}

function formatTyping(value: string, previousValue: string) {
  const trimmed = value.trim();
  const isoPaste = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoPaste) return `${isoPaste[3]}-${isoPaste[2]}-${isoPaste[1]}`;

  const slashPaste = /^(\d{2})\/(\d{2})\/(\d{2}|\d{4})$/.exec(trimmed);
  if (slashPaste) {
    const year =
      slashPaste[3].length === 2 ? `20${slashPaste[3]}` : slashPaste[3];
    return `${slashPaste[1]}-${slashPaste[2]}-${year}`;
  }

  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (value.length < previousValue.length) {
    return value.replace(/[^\d-]/g, "").slice(0, 10);
  }
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}

/** Renders a typed dd-mm-yyyy date input with a selectable calendar popover. */
export function CalendarDatePicker({
  id,
  value,
  onValueChange,
  placeholder = "dd-mm-yyyy",
  required,
  disabled,
  ariaInvalid,
  ariaDescribedBy,
  className,
}: Readonly<Props>) {
  const [open, setOpen] = useState(false);
  const selected = toLocalDate(value);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Anchor asChild>
        <div className="relative w-full min-w-0 flex-1">
          <Input
            id={id}
            type="text"
            inputMode="numeric"
            placeholder={placeholder}
            maxLength={10}
            required={required}
            disabled={disabled}
            value={value}
            className={cn("pr-10 tabular-nums", className)}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedBy}
            onFocus={() => setOpen(true)}
            onChange={(event) =>
              onValueChange(formatTyping(event.currentTarget.value, value))
            }
          />
          <Popover.Trigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={disabled}
              aria-label="Open calendar"
              aria-expanded={open}
              className="absolute top-1/2 right-1.5 -translate-y-1/2"
            >
              <CalendarDays aria-hidden="true" />
            </Button>
          </Popover.Trigger>
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 rounded-md border bg-popover p-0 text-popover-foreground shadow-md"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <Calendar
            mode="single"
            selected={selected}
            onSelect={(date) => {
              if (!date) return;
              onValueChange(formatDate(date));
              setOpen(false);
            }}
            captionLayout="dropdown"
            startMonth={new Date(1900, 0)}
            endMonth={new Date(2100, 11)}
            autoFocus
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

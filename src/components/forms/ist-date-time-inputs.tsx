"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerItem,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { formatDate, formatTime } from "@/lib/utils";

type Meridiem = "AM" | "PM";

/** Converts or formats initial date text for its consumer. */
function toInitialDateText(value?: string) {
  if (!value) return "";
  const trimmed = value.trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(trimmed)) return trimmed;
  if (/^\d{2}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed.slice(0, 6)}20${trimmed.slice(6)}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return formatDate(`${trimmed}T00:00:00+05:30`);
  }
  return trimmed;
}

/** Converts or formats initial time parts for its consumer. */
function toInitialTimeParts(value?: string): {
  time: string;
  period: Meridiem;
} {
  if (!value) return { time: "", period: "AM" };
  const formatted = formatTime(value);
  const match = /^(\d{2}:\d{2})\s+(AM|PM)$/i.exec(formatted);
  if (!match) return { time: "", period: "AM" };
  return {
    time: match[1],
    period: match[2].toUpperCase() === "PM" ? "PM" : "AM",
  };
}

/** Converts or formats initial date time parts for its consumer. */
function toInitialDateTimeParts(value?: string): {
  date: string;
  time: string;
  period: Meridiem;
} {
  if (!value) return { date: "", time: "", period: "AM" };
  const trimmed = value.trim();
  const isoMatch = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(trimmed);
  if (isoMatch) {
    return {
      date: toInitialDateText(isoMatch[1]),
      ...toInitialTimeParts(isoMatch[2]),
    };
  }

  const displayMatch =
    /^(\d{2}-\d{2}-(?:\d{4}|\d{2}))\s+(\d{2}:\d{2}\s+(?:AM|PM))$/i.exec(
      trimmed,
    );
  if (displayMatch) {
    return {
      date: toInitialDateText(displayMatch[1]),
      ...toInitialTimeParts(displayMatch[2]),
    };
  }
  return { date: "", time: "", period: "AM" };
}

/** Converts or formats date typing for its consumer. */
function formatDateTyping(nextValue: string, previousValue: string) {
  const isoPaste = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nextValue.trim());
  if (isoPaste) {
    return `${isoPaste[3]}-${isoPaste[2]}-${isoPaste[1]}`;
  }

  const slashPaste = /^(\d{2})\/(\d{2})\/(\d{2}|\d{4})$/.exec(nextValue.trim());
  if (slashPaste) {
    const year =
      slashPaste[3].length === 2 ? `20${slashPaste[3]}` : slashPaste[3];
    return `${slashPaste[1]}-${slashPaste[2]}-${year}`;
  }

  const digits = nextValue.replace(/\D/g, "").slice(0, 8);
  const isDeleting = nextValue.length < previousValue.length;
  if (isDeleting) {
    return nextValue.replace(/[^\d-]/g, "").slice(0, 10);
  }

  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}

/** Converts or formats time typing for its consumer. */
function formatTimeTyping(nextValue: string, previousValue: string) {
  const digits = nextValue.replace(/\D/g, "").slice(0, 4);
  const isDeleting = nextValue.length < previousValue.length;
  if (isDeleting) {
    return nextValue.replace(/[^\d:]/g, "").slice(0, 5);
  }

  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

/** Renders the meridiem picker component. */
function MeridiemPicker({
  value,
  onChange,
  ariaLabel,
}: Readonly<{
  value: Meridiem;
  onChange: (next: Meridiem) => void;
  ariaLabel: string;
}>) {
  return (
    <DropdownMenuPicker
      value={value}
      onValueChange={(next) => onChange(next === "PM" ? "PM" : "AM")}
    >
      <DropdownMenuPickerTrigger
        aria-label={ariaLabel}
        className="w-18 shrink-0"
      >
        <DropdownMenuPickerValue />
      </DropdownMenuPickerTrigger>
      <DropdownMenuPickerContent>
        <DropdownMenuPickerItem value="AM">AM</DropdownMenuPickerItem>
        <DropdownMenuPickerItem value="PM">PM</DropdownMenuPickerItem>
      </DropdownMenuPickerContent>
    </DropdownMenuPicker>
  );
}

/** Renders the ist date input component. */
export function IstDateInput({
  id,
  name,
  defaultValue,
  required,
  ariaInvalid,
  ariaDescribedBy,
  onValueChange,
}: Readonly<{
  id: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  onValueChange?: (value: string) => void;
}>) {
  const [dateText, setDateText] = useState(() =>
    toInitialDateText(defaultValue),
  );

  return (
    <>
      <Input
        id={id}
        type="text"
        inputMode="numeric"
        placeholder="dd-mm-yyyy"
        maxLength={10}
        required={required}
        value={dateText}
        className="tabular-nums"
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        onChange={(event) => {
          const next = formatDateTyping(event.currentTarget.value, dateText);
          setDateText(next);
          onValueChange?.(next.trim());
        }}
      />
      <input type="hidden" name={name} value={dateText.trim()} />
    </>
  );
}

/** Renders the ist time input component. */
export function IstTimeInput({
  id,
  name,
  defaultValue,
  required,
  ariaInvalid,
  ariaDescribedBy,
}: Readonly<{
  id: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
}>) {
  const initial = toInitialTimeParts(defaultValue);
  const [timeText, setTimeText] = useState(initial.time);
  const [period, setPeriod] = useState<Meridiem>(initial.period);
  const submittedValue = timeText.trim() ? `${timeText.trim()} ${period}` : "";

  return (
    <div className="flex items-center gap-2">
      <Input
        id={id}
        type="text"
        inputMode="numeric"
        placeholder="hh:mm"
        maxLength={5}
        required={required}
        value={timeText}
        className="min-w-0 flex-1 tabular-nums"
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        onChange={(event) =>
          setTimeText(formatTimeTyping(event.currentTarget.value, timeText))
        }
      />
      <MeridiemPicker
        value={period}
        onChange={setPeriod}
        ariaLabel="AM or PM"
      />
      <input type="hidden" name={name} value={submittedValue} />
    </div>
  );
}

/** Renders the ist date time input component. */
export function IstDateTimeInput({
  id,
  name,
  defaultValue,
  ariaInvalid,
  ariaDescribedBy,
}: Readonly<{
  id: string;
  name: string;
  defaultValue?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
}>) {
  const initial = toInitialDateTimeParts(defaultValue);
  const [dateText, setDateText] = useState(initial.date);
  const [timeText, setTimeText] = useState(initial.time);
  const [period, setPeriod] = useState<Meridiem>(initial.period);

  const trimmedDate = dateText.trim();
  const trimmedTime = timeText.trim();
  let submittedValue = "incomplete";
  if (!trimmedDate && !trimmedTime) submittedValue = "";
  else if (trimmedDate && trimmedTime) {
    submittedValue = `${trimmedDate} ${trimmedTime} ${period}`;
  }

  return (
    <div className="flex items-center gap-2">
      <Input
        id={id}
        type="text"
        inputMode="numeric"
        placeholder="dd-mm-yyyy"
        maxLength={10}
        value={dateText}
        className="min-w-0 flex-1 tabular-nums"
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        onChange={(event) =>
          setDateText(formatDateTyping(event.currentTarget.value, dateText))
        }
      />
      <Input
        type="text"
        inputMode="numeric"
        placeholder="hh:mm"
        maxLength={5}
        value={timeText}
        aria-label="Time (hh:mm)"
        className="w-20 shrink-0 text-center tabular-nums"
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        onChange={(event) =>
          setTimeText(formatTimeTyping(event.currentTarget.value, timeText))
        }
      />
      <MeridiemPicker
        value={period}
        onChange={setPeriod}
        ariaLabel="AM or PM"
      />
      {(trimmedDate || trimmedTime) && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Clear date and time"
          onClick={() => {
            setDateText("");
            setTimeText("");
            setPeriod("AM");
          }}
        >
          <X aria-hidden="true" />
        </Button>
      )}
      <input type="hidden" name={name} value={submittedValue} />
    </div>
  );
}

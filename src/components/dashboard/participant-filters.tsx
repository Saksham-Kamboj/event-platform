"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IstDateInput } from "@/components/forms/ist-date-time-inputs";
import {
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerItem,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { routes } from "@/lib/routes";
import { parseDisplayDateToIso } from "@/lib/utils";

type FilterState = {
  q: string;
  ticket: string;
  from: string;
  to: string;
};

type Props = {
  eventId: string;
  categories: { id: string; name: string }[];
  initialFilters: FilterState;
};

/** Builds the query value from the supplied inputs. */
function buildQuery(filters: FilterState) {
  const search = new URLSearchParams();
  const q = filters.q.trim();
  if (q) search.set("q", q);
  if (filters.ticket && filters.ticket !== "all") {
    search.set("ticket", filters.ticket);
  }
  if (filters.from && parseDisplayDateToIso(filters.from)) {
    search.set("from", filters.from);
  }
  if (filters.to && parseDisplayDateToIso(filters.to)) {
    search.set("to", filters.to);
  }
  return search.toString();
}

/** Renders the participant filters component. */
export function ParticipantFilters({
  eventId,
  categories,
  initialFilters,
}: Readonly<Props>) {
  const router = useRouter();
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const filtersRef = useRef(filters);
  const lastQueryRef = useRef(buildQuery(initialFilters));
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Applies the selected filters to the URL and refreshes the participant list. */
  function pushFilters(nextFilters: FilterState) {
    const query = buildQuery(nextFilters);
    if (query === lastQueryRef.current) return;
    lastQueryRef.current = query;
    router.replace(routes.dashboard.events.participants(eventId, query), {
      scroll: false,
    });
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  /** Handles search change. */
  function handleSearchChange(value: string) {
    const next = { ...filtersRef.current, q: value };
    filtersRef.current = next;
    setFilters(next);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      pushFilters(next);
    }, 250);
  }

  /** Handles ticket change. */
  function handleTicketChange(value: string) {
    const next = { ...filtersRef.current, ticket: value };
    filtersRef.current = next;
    setFilters(next);
    pushFilters(next);
  }

  /** Handles date change. */
  function handleDateChange(key: "from" | "to", value: string) {
    const next = { ...filtersRef.current, [key]: value };
    filtersRef.current = next;
    setFilters(next);
    if (value === "" || parseDisplayDateToIso(value) !== null) {
      pushFilters(next);
    }
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <div className="space-y-2 xl:col-span-2">
        <Label htmlFor="participant-search">Name, email or phone</Label>
        <Input
          id="participant-search"
          type="search"
          value={filters.q}
          maxLength={100}
          placeholder="Search participants"
          onChange={(event) => handleSearchChange(event.currentTarget.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="participant-ticket">Ticket category</Label>
        <DropdownMenuPicker
          value={filters.ticket}
          onValueChange={handleTicketChange}
        >
          <DropdownMenuPickerTrigger id="participant-ticket" className="w-full">
            <DropdownMenuPickerValue placeholder="All categories" />
          </DropdownMenuPickerTrigger>
          <DropdownMenuPickerContent>
            <DropdownMenuPickerItem value="all">
              All categories
            </DropdownMenuPickerItem>
            {categories.map((category) => (
              <DropdownMenuPickerItem key={category.id} value={category.id}>
                {category.name}
              </DropdownMenuPickerItem>
            ))}
          </DropdownMenuPickerContent>
        </DropdownMenuPicker>
      </div>
      <div className="space-y-2">
        <Label htmlFor="participant-from">Registered from</Label>
        <IstDateInput
          id="participant-from"
          name="from"
          defaultValue={filters.from}
          onValueChange={(value) => handleDateChange("from", value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="participant-to">Registered to</Label>
        <IstDateInput
          id="participant-to"
          name="to"
          defaultValue={filters.to}
          onValueChange={(value) => handleDateChange("to", value)}
        />
      </div>
    </div>
  );
}

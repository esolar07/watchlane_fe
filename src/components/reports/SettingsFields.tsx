"use client";

import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const FALLBACK_TIME_ZONES = ["UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Europe/Berlin", "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney"];

function allTimeZones(): string[] {
  try {
    const zones = Intl.supportedValuesOf("timeZone");
    return zones.includes("UTC") ? zones : ["UTC", ...zones];
  } catch {
    return FALLBACK_TIME_ZONES;
  }
}

/** Searchable IANA time zone list. */
export function TimeZonePicker({ id, value, onChange, disabled }: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [zones] = useState(allTimeZones);
  const needle = query.trim().toLowerCase().replace(/\s+/g, "_");
  const matches = needle ? zones.filter((zone) => zone.toLowerCase().includes(needle)) : zones;

  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) setQuery(""); }}>
      <PopoverTrigger asChild disabled={disabled}>
        <Button id={id} type="button" variant="outline" className="w-full justify-between font-normal sm:w-72" role="combobox" aria-expanded={open}>
          <span className="truncate">{value}</span>
          <ChevronDown className="h-4 w-4 opacity-60" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-1">
        <Input
          autoFocus
          placeholder="Search time zones"
          aria-label="Search time zones"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mb-1 h-8"
        />
        <ul role="listbox" aria-label="Time zones" className="max-h-64 overflow-y-auto">
          {matches.slice(0, 200).map((zone) => (
            <li key={zone} role="option" aria-selected={zone === value}>
              <button
                type="button"
                onClick={() => { onChange(zone); setOpen(false); setQuery(""); }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                <span className="flex-1 truncate">{zone}</span>
                {zone === value && <Check className="h-4 w-4" aria-hidden="true" />}
              </button>
            </li>
          ))}
          {matches.length === 0 && <li className="px-2 py-3 text-sm text-muted-foreground">No matching time zone</li>}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

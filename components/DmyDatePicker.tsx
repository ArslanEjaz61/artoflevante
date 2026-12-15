"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { formatDmyInput, parseFlexibleDate } from "@/lib/format-date";

interface DmyDatePickerProps {
  value: string;
  onChange: (dmy: string) => void;
  placeholder?: string;
  className?: string;
  minYear?: number;
  maxDate?: Date;
  dropUp?: boolean;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function DmyDatePicker({
  value,
  onChange,
  placeholder = "DD/MM/YYYY",
  className = "",
  minYear = 1920,
  maxDate,
  dropUp = false,
}: DmyDatePickerProps) {
  const effectiveMax = useMemo(() => maxDate ?? new Date(), [maxDate]);
  const maxYear = effectiveMax.getFullYear();

  const parsedSelected = useMemo(() => {
    if (!value || value.length < 10) return null;
    return parseFlexibleDate(value);
  }, [value]);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState<number>(() =>
    parsedSelected ? parsedSelected.getUTCFullYear() : 2000
  );
  const [viewMonth, setViewMonth] = useState<number>(() =>
    parsedSelected ? parsedSelected.getUTCMonth() : 0
  );

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = maxYear; y >= minYear; y--) {
      list.push(y);
    }
    return list;
  }, [maxYear, minYear]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const handleToggle = () => {
    if (!open && parsedSelected) {
      setViewYear(parsedSelected.getUTCFullYear());
      setViewMonth(parsedSelected.getUTCMonth());
    }
    setOpen((prev) => !prev);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      if (viewYear > minYear) {
        setViewYear((y) => y - 1);
        setViewMonth(11);
      }
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      if (viewYear < maxYear) {
        setViewYear((y) => y + 1);
        setViewMonth(0);
      }
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDay = (day: number) => {
    const dd = String(day).padStart(2, "0");
    const mm = String(viewMonth + 1).padStart(2, "0");
    onChange(`${dd}/${mm}/${viewYear}`);
    setOpen(false);
  };

  const isDayDisabled = (day: number) => {
    const candidate = new Date(viewYear, viewMonth, day);
    const maxEnd = new Date(
      effectiveMax.getFullYear(),
      effectiveMax.getMonth(),
      effectiveMax.getDate()
    );
    return candidate > maxEnd;
  };

  const isDaySelected = (day: number) => {
    if (!parsedSelected) return false;
    return (
      parsedSelected.getUTCFullYear() === viewYear &&
      parsedSelected.getUTCMonth() === viewMonth &&
      parsedSelected.getUTCDate() === day
    );
  };

  return (
    <div className="relative" ref={containerRef}>
      <div className="relative flex items-center">
        <input
          type="text"
          inputMode="numeric"
          maxLength={10}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(formatDmyInput(e.target.value))}
          className={
            className ||
            "w-full pl-3.5 pr-10 py-2.5 text-xs bg-[#FAF7F4] border border-[#EAE3DC] rounded-xl text-[#1E1815] font-mono focus:outline-none focus:border-[#0E331E]"
          }
        />
        <button
          type="button"
          onClick={handleToggle}
          aria-label="Open date picker"
          title="Select date from calendar"
          className="absolute right-2 p-1.5 rounded-lg text-[#7A6E67] hover:text-[#0E331E] hover:bg-[#EFE9E2] transition-colors cursor-pointer"
        >
          <Calendar className="w-4 h-4" />
        </button>
      </div>

      {open && (
        <div
          className={`absolute left-0 right-0 sm:right-auto sm:w-72 bg-white border border-[#EAE3DC] rounded-2xl shadow-2xl p-3 z-50 ${
            dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          {/* Header: Month & Year Controls */}
          <div className="flex items-center justify-between gap-1.5 mb-2.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg bg-[#FAF7F4] hover:bg-[#EFE9E2] text-[#1E1815] cursor-pointer shrink-0"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5 flex-1 min-w-0 justify-center">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="px-2 py-1 text-xs font-bold bg-[#FAF7F4] border border-[#EAE3DC] rounded-lg text-[#1E1815] focus:outline-none focus:border-[#0E331E] cursor-pointer"
                aria-label="Month"
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m.slice(0, 3)}
                  </option>
                ))}
              </select>

              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="px-2 py-1 text-xs font-bold bg-[#FAF7F4] border border-[#EAE3DC] rounded-lg text-[#1E1815] focus:outline-none focus:border-[#0E331E] cursor-pointer"
                aria-label="Year"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg bg-[#FAF7F4] hover:bg-[#EFE9E2] text-[#1E1815] cursor-pointer shrink-0"
              aria-label="Next month"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="text-[10px] font-extrabold text-[#7A6E67] py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {calendarDays.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="h-8" />;
              }
              const disabled = isDayDisabled(day);
              const selected = isDaySelected(day);
              return (
                <button
                  key={day}
                  type="button"
                  disabled={disabled}
                  onClick={() => selectDay(day)}
                  className={`h-8 rounded-lg text-xs font-bold transition-colors ${
                    selected
                      ? "bg-[#0E331E] text-white shadow-xs cursor-pointer"
                      : disabled
                      ? "text-[#C5BBB3] cursor-not-allowed"
                      : "text-[#1E1815] hover:bg-[#FAF7F4] hover:text-[#0E331E] cursor-pointer"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="mt-2.5 pt-2 border-t border-[#EAE3DC] flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="font-bold text-[#7A6E67] hover:text-[#1E1815] px-1.5 py-0.5 rounded cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="font-bold text-[#0E331E] hover:underline px-1.5 py-0.5 rounded cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

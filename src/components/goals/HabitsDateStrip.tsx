"use client";

import { useMemo } from "react";
import { format, startOfWeek, addDays } from "date-fns";
import { cn } from "@/lib/utils";
import { soundFX } from "@/components/shared/SoundFX";

export interface HabitsDateStripProps {
  selectedDate: string; // "yyyy-MM-dd"
  onSelectDate: (date: string) => void;
  className?: string;
}

export function HabitsDateStrip({
  selectedDate,
  onSelectDate,
  className,
}: HabitsDateStripProps) {
  const todayStr = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);

  const weekDays = useMemo(() => {
    const [y, m, d] = (selectedDate || todayStr).split("-").map(Number);
    const validBase = y && m && d ? new Date(y, m - 1, d) : new Date();
    const weekStart = startOfWeek(validBase, { weekStartsOn: 1 });

    return Array.from({ length: 7 }).map((_, i) => {
      const date = addDays(weekStart, i);
      const dateStr = format(date, "yyyy-MM-dd");
      return {
        date,
        dateStr,
        dayLabel: format(date, "EEE"),
        dayNum: format(date, "d"),
        isToday: dateStr === todayStr,
        isSelected: dateStr === selectedDate,
      };
    });
  }, [selectedDate, todayStr]);

  return (
    <div
      role="group"
      aria-label="This week"
      className={cn("w-full grid grid-cols-7 gap-1.5 sm:gap-2 select-none", className)}
    >
      {weekDays.map((day) => (
        <button
          key={day.dateStr}
          type="button"
          onClick={() => {
            soundFX.playPop();
            soundFX.vibrate(8);
            onSelectDate(day.dateStr);
          }}
          className={cn(
            "relative py-2.5 px-1 rounded-[20px] transition-all duration-150 cursor-pointer flex flex-col items-center justify-center min-h-[58px] active:scale-95",
            day.isSelected
              ? "bg-[var(--ink)] text-[var(--canvas)] font-semibold"
              : day.isToday
              ? "bg-[var(--surface)] text-[var(--ink)] font-semibold"
              : "bg-[var(--surface-recessed)]/70 text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)] font-medium"
          )}
          title={`${day.dayLabel} ${day.dayNum}${day.isToday ? " (Today)" : ""}`}
        >
          <span
            className={cn(
              "text-[11px] leading-none",
              day.isSelected ? "opacity-75" : "text-[var(--ink-tertiary)]"
            )}
          >
            {day.dayLabel.slice(0, 3)}
          </span>
          <span className="text-[16px] font-mono font-semibold mt-1 leading-none tabular-nums">
            {day.dayNum}
          </span>
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 rounded-full mt-1 transition-opacity",
              day.isToday
                ? day.isSelected
                  ? "bg-[#E85A34] opacity-100"
                  : "bg-[#E85A34] opacity-100"
                : "opacity-0"
            )}
          />
        </button>
      ))}
    </div>
  );
}

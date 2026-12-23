"use client";

import { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import {
  computeHorizonDays,
  type HorizonDayItem,
} from "@/components/today/useTodayCockpitViewModel";

interface HorizonWeekStripProps {
  currentDateObj: Date;
  selectedDate: string;
  isToday: boolean;
  onSelectDate: (dateStr: string) => void;
  onPrevDay: () => void;
  onNextDay: () => void;
  onJumpToToday: () => void;
  completedDatesSet?: Set<string>;
  className?: string;
}

export function HorizonWeekStrip({
  currentDateObj,
  selectedDate,
  isToday,
  onSelectDate,
  onPrevDay,
  onNextDay,
  onJumpToToday,
  completedDatesSet,
  className,
}: HorizonWeekStripProps) {
  const horizonDays = useMemo(() => {
    return computeHorizonDays(currentDateObj, selectedDate, completedDatesSet);
  }, [currentDateObj, selectedDate, completedDatesSet]);

  const handleSelect = (d: HorizonDayItem) => {
    if (d.dateStr === selectedDate) return;
    soundFX.playPop();
    soundFX.vibrate(15);
    onSelectDate(d.dateStr);
  };

  const handlePrev = () => {
    soundFX.playPop();
    onPrevDay();
  };

  const handleNext = () => {
    soundFX.playPop();
    onNextDay();
  };

  const handleToday = () => {
    soundFX.playPop();
    soundFX.vibrate(20);
    onJumpToToday();
  };

  return (
    <div
      className={cn(
        "w-full flex items-center justify-center gap-1 sm:gap-1.5 select-none overflow-x-auto no-scrollbar py-0.5",
        className
      )}
      role="region"
      aria-label="7-Day Horizon Date Selector"
    >
      {/* 1. Prev Day Nudge Button */}
      <button
        type="button"
        onClick={handlePrev}
        className="size-8 rounded-full bg-[var(--surface-recessed)] hover:bg-[var(--surface)] flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95 text-[var(--ink)]"
        aria-label="Previous Day"
      >
        <ChevronLeft className="size-4 stroke-[2.2]" />
      </button>

      {/* 2. 7-Day Magnetic Horizon Rail */}
      <div className="flex-1 min-w-0 grid grid-cols-7 gap-1 sm:gap-1.5">
        {horizonDays.map((day) => {
          const isSelected = day.isSelected;
          const isCurrentToday = day.isToday;

          return (
            <button
              key={day.dateStr}
              type="button"
              onClick={() => handleSelect(day)}
              className={cn(
                "relative flex flex-col items-center justify-center h-12 sm:h-13 px-0.5 sm:px-2 rounded-[16px] transition-all cursor-pointer active:scale-95",
                isSelected
                  ? "bg-[#1B1917] text-[#FAF7F2] font-semibold"
                  : "bg-transparent hover:bg-[var(--surface-recessed)]/80 text-[var(--ink)] font-medium"
              )}
              aria-label={`Select ${day.dayName}, ${day.dateStr}`}
              aria-current={isSelected ? "date" : undefined}
            >
              <span
                className={cn(
                  "font-sans text-[10.5px] font-medium leading-tight",
                  isSelected
                    ? "text-[#FAF7F2]/75"
                    : isCurrentToday
                    ? "text-[#E85A34] font-semibold"
                    : "text-[var(--ink-tertiary)]"
                )}
              >
                {day.dayName.slice(0, 3)}
              </span>

              <span
                className={cn(
                  "font-mono font-semibold text-[13px] sm:text-[14px] leading-none mt-1 tabular-nums",
                  isSelected ? "text-[#FAF7F2]" : "text-[var(--ink)]"
                )}
              >
                {day.dayNumber}
              </span>

              {/* Telemetry Status Pip */}
              <span className="mt-1 flex items-center justify-center">
                {day.isCompleted ? (
                  <span className="size-1.5 rounded-full bg-[var(--pastel-mint)]" />
                ) : isCurrentToday ? (
                  <span className="size-1.5 rounded-full bg-[#E85A34]" />
                ) : (
                  <span className="size-1 rounded-full bg-transparent" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. Next Day Nudge Button */}
      <button
        type="button"
        onClick={handleNext}
        className="size-8 rounded-full bg-[var(--surface-recessed)] hover:bg-[var(--surface)] flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95 text-[var(--ink)]"
        aria-label="Next Day"
      >
        <ChevronRight className="size-4 stroke-[2.2]" />
      </button>

      {/* 4. Quick "Today" Snap Pill (Visible when looking at past/future dates) */}
      {!isToday && (
        <button
          type="button"
          onClick={handleToday}
          className="h-8 px-3 rounded-full bg-[#1B1917] text-[#FAF7F2] font-sans font-semibold text-[12px] transition-all cursor-pointer shrink-0 whitespace-nowrap flex items-center gap-1 active:scale-95"
        >
          <span>Today</span>
        </button>
      )}
    </div>
  );
}

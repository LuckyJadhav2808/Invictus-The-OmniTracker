"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { format, subDays } from "date-fns";
import { useHabits, useMonthHabitLogs } from "@/lib/queries/goals";
import { useTransactions, useCategories } from "@/lib/queries/money";
import {
  generateYearlyMatrixData,
  MatrixFilterType,
  MatrixRangeType,
  ActivityDayDetail,
} from "@/lib/utils/activity-matrix";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface YearlyActivityMatrixProps {
  initialFilter?: MatrixFilterType;
  initialRange?: MatrixRangeType;
  className?: string;
  title?: string;
}

export function YearlyActivityMatrix({
  initialFilter = "all",
  initialRange = "1y",
  className,
  title = "365-Day Life Momentum Matrix",
}: YearlyActivityMatrixProps) {
  const [filter, setFilter] = useState<MatrixFilterType>(initialFilter);
  const [range, setRange] = useState<MatrixRangeType>(initialRange);
  const [selectedDay, setSelectedDay] = useState<ActivityDayDetail | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => format(today, "yyyy-MM-dd"), [today]);
  const rangeStartStr = useMemo(() => {
    const days = range === "3m" ? 95 : range === "6m" ? 185 : 370;
    return format(subDays(today, days), "yyyy-MM-dd");
  }, [today, range]);

  const { data: habits = [] } = useHabits();
  const { data: habitLogs = [] } = useMonthHabitLogs(rangeStartStr, todayStr);
  const { data: transactions = [] } = useTransactions();
  const { data: categories = [] } = useCategories();

  const habitsMap = useMemo(() => {
    const map: Record<string, string> = {};
    habits.forEach((h) => {
      map[h.id] = h.title;
    });
    return map;
  }, [habits]);

  const categoriesMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [categories]);

  const { weeks, stats } = useMemo(() => {
    return generateYearlyMatrixData(
      habitLogs,
      transactions,
      filter,
      range,
      habitsMap,
      categoriesMap
    );
  }, [habitLogs, transactions, filter, range, habitsMap, categoriesMap]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = scrollContainerRef.current.scrollWidth;
    }
  }, [range, weeks]);

  useEffect(() => {
    if (!selectedDay && weeks.length > 0) {
      const lastWeek = weeks[weeks.length - 1];
      const todayCell =
        lastWeek.days.find((d) => d.isToday) || lastWeek.days[lastWeek.days.length - 1];
      if (todayCell) setSelectedDay(todayCell);
    }
  }, [weeks, selectedDay]);

  const getCellColor = (intensity: number, filterType: MatrixFilterType) => {
    if (intensity === 0) return "bg-[#EDE9E3]";
    if (filterType === "habits") {
      return ["bg-[#EDE9E3]", "bg-[#CBEFF9]", "bg-[#90DAF0]", "bg-[#67C7E4]", "bg-[#1B1917]"][intensity] || "bg-[#EDE9E3]";
    }
    if (filterType === "money") {
      return ["bg-[#EDE9E3]", "bg-[#F7E5B8]", "bg-[#EFD089]", "bg-[#E6BA62]", "bg-[#1B1917]"][intensity] || "bg-[#EDE9E3]";
    }
    return ["bg-[#EDE9E3]", "bg-[#CBEBD4]", "bg-[#A2DFB3]", "bg-[#8FD1A2]", "bg-[#1B1917]"][intensity] || "bg-[#EDE9E3]";
  };

  const dayRowLabels = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-semibold text-[#1B1917]">{title}</h2>
          <p className="font-mono text-[12px] text-[#57524C] mt-0.5">
            {stats.totalActions} Total Actions · {stats.activeDaysCount} Active Days ({stats.activePercentage}%)
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Filter Pills */}
          <div className="flex rounded-full bg-[#F7F4EF] p-0.5">
            {([
              { id: "all", label: "All" },
              { id: "habits", label: "Habits" },
              { id: "money", label: "Ledger" },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "px-3 h-8 rounded-full text-[12px] font-semibold cursor-pointer transition-colors",
                  filter === tab.id ? "bg-[#1B1917] text-white" : "text-[#57524C] hover:text-[#1B1917]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Range Pills */}
          <div className="flex rounded-full bg-[#F7F4EF] p-0.5">
            {(["3m", "6m", "1y"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={cn(
                  "px-2.5 h-8 rounded-full font-mono text-[11.5px] font-semibold uppercase cursor-pointer transition-colors",
                  range === r ? "bg-[#1B1917] text-white" : "text-[#57524C] hover:text-[#1B1917]"
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Heatmap Dots Grid */}
      <div className="space-y-2">
        <div
          ref={scrollContainerRef}
          className="overflow-x-auto no-scrollbar touch-pan-x rounded-[20px] bg-[#FAF7F2] p-4"
        >
          <div className="min-w-max flex gap-2">
            <div className="flex flex-col justify-between pt-5 pb-0.5 pr-1 text-[10px] font-mono text-[#8E877E] select-none">
              {dayRowLabels.map((lbl, idx) => (
                <span key={idx} className="h-3.5 leading-[14px]">
                  {lbl}
                </span>
              ))}
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex gap-1.5 h-4">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="w-3.5 text-[10px] font-mono text-[#57524C]">
                    {week.monthLabel ? week.monthLabel.slice(0, 3) : ""}
                  </div>
                ))}
              </div>

              <div className="flex gap-1.5">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="flex flex-col gap-1.5">
                    {week.days.map((day, dIdx) => {
                      const isSelected = selectedDay?.dateStr === day.dateStr;
                      return (
                        <button
                          key={dIdx}
                          type="button"
                          onClick={() => setSelectedDay(day)}
                          onMouseEnter={() => setSelectedDay(day)}
                          title={`${day.shortDate}: ${day.totalScore} action(s)`}
                          className={cn(
                            "size-3.5 rounded-full transition-transform cursor-pointer",
                            getCellColor(day.intensity, filter),
                            day.isToday && "bg-[#1B1917]",
                            isSelected && "ring-2 ring-offset-1 ring-[#1B1917] scale-110"
                          )}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Legend & Jump */}
        <div className="flex items-center justify-between text-[12px] text-[#57524C] px-0.5">
          <button
            type="button"
            onClick={() => {
              if (scrollContainerRef.current) {
                scrollContainerRef.current.scrollTo({
                  left: scrollContainerRef.current.scrollWidth,
                  behavior: "smooth",
                });
              }
            }}
            className="inline-flex items-center gap-1 font-medium hover:text-[#1B1917] cursor-pointer"
          >
            <span>Jump to today</span>
            <ArrowRight className="size-3.5" />
          </button>

          <div className="flex items-center gap-1.5">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={cn("size-2.5 rounded-full", getCellColor(lvl, filter))}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>

      {/* Selected Day Breakdown */}
      {selectedDay && (
        <div className="rounded-[20px] bg-[#FAF7F2] px-4 py-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[#1B1917]" aria-hidden="true" />
              <span className="text-[14px] font-semibold text-[#1B1917]">{selectedDay.shortDate}</span>
              {selectedDay.isToday && (
                <span className="px-2 py-0.5 rounded-full bg-white font-mono text-[10px] font-semibold text-[#1B1917]">
                  Today
                </span>
              )}
            </div>
            <span className="font-mono text-[12px] text-[#57524C]">
              {selectedDay.totalScore} {selectedDay.totalScore === 1 ? "action" : "actions"}
            </span>
          </div>

          {selectedDay.totalScore === 0 ? (
            <p className="text-[13px] text-[#57524C]">
              Rest or recovery day — no logged habits or expenses on this date.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-[14px] bg-white px-3.5 py-2.5 space-y-1">
                <p className="font-mono text-[10.5px] font-semibold uppercase text-[#1E7B9C]">
                  Habits ({selectedDay.habitCount})
                </p>
                {selectedDay.habitTitles.length > 0 ? (
                  selectedDay.habitTitles.map((t, i) => (
                    <p key={i} className="text-[13px] font-medium text-[#1B1917] truncate">
                      ✓ {t}
                    </p>
                  ))
                ) : (
                  <p className="text-[12.5px] text-[#8E877E]">None logged</p>
                )}
              </div>

              <div className="rounded-[14px] bg-white px-3.5 py-2.5 space-y-1">
                <p className="font-mono text-[10.5px] font-semibold uppercase text-[#B87600]">
                  Ledger ({selectedDay.transactionCount})
                </p>
                {selectedDay.transactionSummaries.length > 0 ? (
                  selectedDay.transactionSummaries.map((s, i) => (
                    <p key={i} className="text-[13px] font-medium text-[#1B1917] truncate">
                      · {s}
                    </p>
                  ))
                ) : (
                  <p className="text-[12.5px] text-[#8E877E]">0 expenses</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

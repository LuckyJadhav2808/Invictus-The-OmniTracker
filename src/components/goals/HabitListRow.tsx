"use client";

import { useState } from "react";
import * as LucideIcons from "lucide-react";
import { type Habit, type Streak } from "@/types";
import {
  Flame,
  Check,
  Clock,
  ChevronDown,
  Edit3,
  Trash2,
  ArrowUpRight,
  FastForward,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { soundFX } from "@/components/shared/SoundFX";
import { SwipeActionRow } from "@/components/mobile/SwipeActionRow";

export interface WeekDayStatus {
  dateStr: string;
  dayLabel: string;
  dayNum: string;
  isToday: boolean;
  isSelected?: boolean;
  isCompleted?: boolean;
}

export interface HabitListRowProps {
  habit: Habit;
  streak?: Streak;
  isCompletedToday: boolean;
  isRestDay?: boolean;
  onToggle: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onSkip?: () => void;
  onViewDetail?: () => void;
  weekDays?: WeekDayStatus[];
  onToggleDate?: (dateStr: string) => void;
}

const SOFT_ICON_BG: Record<string, string> = {
  amber: "bg-[var(--pastel-gold)]/35",
  gold: "bg-[var(--pastel-gold)]/35",
  rose: "bg-[var(--pastel-coral)]/35",
  coral: "bg-[var(--pastel-coral)]/35",
  red: "bg-[var(--pastel-coral)]/35",
  blue: "bg-[var(--pastel-sky)]/35",
  sky: "bg-[var(--pastel-sky)]/35",
  cyan: "bg-[var(--pastel-sky)]/35",
  emerald: "bg-[var(--pastel-mint)]/35",
  green: "bg-[var(--pastel-mint)]/35",
  mint: "bg-[var(--pastel-mint)]/35",
  purple: "bg-[var(--pastel-lavender)]/35",
  lavender: "bg-[var(--pastel-lavender)]/35",
  pink: "bg-[var(--pastel-rose)]/35",
};

export function HabitListRow({
  habit,
  streak,
  isCompletedToday,
  isRestDay = false,
  onToggle,
  onEdit,
  onDelete,
  onSkip,
  onViewDetail,
  weekDays = [],
  onToggleDate,
}: HabitListRowProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const IconComponent =
    (LucideIcons as Record<string, any>)[habit.icon] || LucideIcons.Target;

  const currentStreak = streak?.currentStreak || 0;
  const iconBg = SOFT_ICON_BG[habit.color || ""] || "bg-[var(--surface-recessed)]";

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundFX.playPop();
    soundFX.vibrate(14);
    onToggle();
  };

  return (
    <SwipeActionRow
      rightAction={{
        icon: <Check className="size-4 stroke-[3]" />,
        label: isCompletedToday ? "Undo" : "Done",
        color: "bg-[var(--pastel-mint)]",
        textColor: "text-[var(--ink)]",
        onTrigger: () => {
          soundFX.playCompleteChime();
          soundFX.vibrate(20);
          onToggle();
        },
      }}
      leftAction={
        onDelete
          ? {
              icon: <Trash2 className="size-4 stroke-[2.2]" />,
              label: "Delete",
              color: "bg-[var(--danger)]",
              textColor: "text-white",
              onTrigger: () => {
                soundFX.playPop();
                onDelete();
              },
            }
          : onEdit
          ? {
              icon: <Edit3 className="size-4 stroke-[2.2]" />,
              label: "Edit",
              color: "bg-[var(--ink)]",
              textColor: "text-[var(--canvas)]",
              onTrigger: () => {
                soundFX.playPop();
                onEdit();
              },
            }
          : undefined
      }
    >
      <div
        className={cn(
          "bg-[var(--surface)] transition-colors select-none",
          isCompletedToday && "bg-[var(--surface)]/70"
        )}
      >
        {/* Main Row Surface */}
        <div className="w-full min-h-[64px] py-3 px-4 flex items-center justify-between gap-3">
          {/* Left: Icon + Title + Meta */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setIsExpanded((prev) => !prev);
            }}
            aria-expanded={isExpanded}
            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
          >
            <span
              className={cn(
                "size-10 rounded-[14px] flex items-center justify-center shrink-0 transition-colors",
                isCompletedToday
                  ? "bg-[var(--pastel-mint)]/45 text-[var(--ink)]"
                  : iconBg
              )}
            >
              <IconComponent className="size-[18px] stroke-[2.1] text-[var(--ink)]" />
            </span>

            <div className="min-w-0 flex-1">
              <h4
                className={cn(
                  "text-[15.5px] font-semibold leading-snug line-clamp-1 tracking-[-0.01em] transition-colors",
                  isCompletedToday
                    ? "line-through text-[var(--ink-tertiary)]"
                    : "text-[var(--ink)]"
                )}
              >
                {habit.title}
              </h4>

              <div className="flex items-center gap-2.5 flex-wrap mt-0.5 text-[12.5px] font-medium text-[var(--ink-muted)] tabular-nums">
                {currentStreak > 0 && (
                  <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
                    <Flame className="size-3.5 text-[#E85A34] fill-[#E85A34]" />
                    <span>{currentStreak}d</span>
                  </span>
                )}
                {habit.reminderTime && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3 text-[var(--ink-tertiary)]" />
                    <span>{habit.reminderTime}</span>
                  </span>
                )}
                {isRestDay && <span className="italic">Rest day</span>}
                {!currentStreak && !habit.reminderTime && !isRestDay && (
                  <span className="text-[var(--ink-tertiary)]">
                    {isCompletedToday ? "Done today" : "Anytime"}
                  </span>
                )}
              </div>
            </div>
          </button>

          {/* Right: Chevron + Soft Circular Checkbox */}
          <div className="flex items-center gap-1.5 shrink-0">
            <ChevronDown
              className={cn(
                "size-4 text-[var(--ink-tertiary)] transition-transform duration-200 hidden sm:block",
                isExpanded && "rotate-180"
              )}
            />

            <button
              type="button"
              onClick={handleToggle}
              aria-label={
                isCompletedToday
                  ? `Mark ${habit.title} not done`
                  : `Mark ${habit.title} done`
              }
              className={cn(
                "size-10 rounded-full flex items-center justify-center cursor-pointer transition-all duration-150 active:scale-90",
                isCompletedToday
                  ? "bg-[var(--pastel-mint)] text-[var(--ink)]"
                  : "bg-[var(--surface-recessed)] text-transparent hover:bg-[var(--pastel-mint)]/40"
              )}
            >
              <Check
                className={cn(
                  "size-4.5 stroke-[2.8] transition-transform duration-150",
                  isCompletedToday ? "scale-100 opacity-100" : "scale-75 opacity-0"
                )}
              />
            </button>
          </div>
        </div>

        {/* Expanded Inline Drawer: 7-Day Strip + Clean Actions */}
        {isExpanded && (
          <div className="px-4 pb-4 pt-2 bg-[var(--surface-hover)]/70 border-t border-[var(--divider)] space-y-3 animate-in fade-in duration-150">
            {weekDays.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[12px] font-medium text-[var(--ink-muted)]">
                  Recent days
                </span>
                <div className="grid grid-cols-7 gap-1.5">
                  {weekDays.map((d) => (
                    <button
                      key={d.dateStr}
                      type="button"
                      onClick={() => {
                        soundFX.playPop();
                        onToggleDate?.(d.dateStr);
                      }}
                      className={cn(
                        "py-2 px-0.5 rounded-[14px] text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[42px] active:scale-95",
                        d.isCompleted
                          ? "bg-[var(--pastel-mint)] text-[var(--ink)] font-semibold"
                          : d.isToday
                          ? "bg-[var(--surface)] text-[var(--ink)] font-semibold ring-1 ring-[var(--ink)]/20"
                          : "bg-[var(--surface)]/70 text-[var(--ink-muted)] hover:bg-[var(--surface)] font-medium"
                      )}
                      title={`${d.dayLabel} ${d.dayNum}: ${d.isCompleted ? "Done" : "Not done"}`}
                    >
                      <span className="text-[10px] leading-none opacity-75">
                        {d.dayLabel.slice(0, 3)}
                      </span>
                      <span className="text-[12px] font-mono font-semibold mt-0.5 leading-none tabular-nums">
                        {d.dayNum}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                {onEdit && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      soundFX.playPop();
                      onEdit();
                    }}
                    className="px-3.5 py-2 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-recessed)] text-[var(--ink)] text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Edit3 className="size-3.5" />
                    <span>Edit</span>
                  </button>
                )}

                {onSkip && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      soundFX.playPop();
                      onSkip();
                    }}
                    className="px-3.5 py-2 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-recessed)] text-[var(--ink-muted)] hover:text-[var(--ink)] text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <FastForward className="size-3.5" />
                    <span>Skip</span>
                  </button>
                )}

                {onDelete && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      soundFX.playPop();
                      onDelete();
                    }}
                    className="px-3 py-2 rounded-full bg-[var(--surface)] hover:bg-[#FEE8E8] text-[var(--danger)] text-[13px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    title="Delete habit"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>

              {onViewDetail && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundFX.playPop();
                    onViewDetail();
                  }}
                  className="px-3.5 py-2 rounded-full bg-[var(--ink)] text-[var(--canvas)] text-[13px] font-semibold flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
                >
                  <span>Open</span>
                  <ArrowUpRight className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </SwipeActionRow>
  );
}

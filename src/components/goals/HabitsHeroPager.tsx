"use client";

import { useState } from "react";
import { Flame, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { soundFX } from "@/components/shared/SoundFX";
import { PastelCard } from "@/components/design";
import { StrobiCompanion } from "@/components/mascot/StrobiCompanion";

export interface HabitsHeroPagerProps {
  dailyCompletionPercent: number;
  weeklyAveragePercent: number;
  longestStreakValue: number;
  streakTarget?: number;
  streakFreeze: {
    tokensAvailable: number;
    frozenDates: string[];
    lastMonthlyCredit?: string;
  };
  completedCount: number;
  dueCount: number;
  userLevel?: number;
  totalXP?: number;
  onOpenShieldInfo: () => void;
  onOpenNewHabit?: () => void;
  className?: string;
}

export function HabitsHeroPager({
  dailyCompletionPercent = 0,
  weeklyAveragePercent = 0,
  longestStreakValue = 0,
  streakTarget = 14,
  streakFreeze,
  completedCount = 0,
  dueCount = 0,
  userLevel = 1,
  totalXP = 0,
  onOpenShieldInfo,
  className,
}: HabitsHeroPagerProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const isConquered = dueCount > 0 && completedCount >= dueCount;

  const slides = [
    { id: "today", label: "Today" },
    { id: "week", label: "Week" },
    { id: "streak", label: "Streak" },
  ];

  const dayLabels = ["M", "T", "W", "T", "F", "S", "S"];

  return (
    <PastelCard
      tone="mint"
      stickerTilt={7}
      className={cn("overflow-visible pt-5 pb-4 px-5 select-none", className)}
      sticker={
        <div className="size-16 rounded-[20px] bg-white ring-[4px] ring-white sticker-cut flex items-center justify-center pointer-events-auto">
          <StrobiCompanion
            state={isConquered ? "celebrate" : longestStreakValue >= 3 ? "fire" : "idle"}
            gear="fitness"
            size={48}
            streakDays={longestStreakValue}
            showAura={false}
          />
        </div>
      }
    >
      {/* Top Meta Pills (Calm white translucent chips) */}
      <div className="flex items-center gap-2 pr-16 mb-3">
        <span className="text-[12px] font-semibold px-2.5 py-1 rounded-full bg-white/75 text-[var(--ink)]">
          Lvl {userLevel} · {totalXP} XP
        </span>
        <button
          type="button"
          onClick={() => {
            soundFX.playPop();
            onOpenShieldInfo();
          }}
          className="text-[12px] font-semibold px-2.5 py-1 rounded-full bg-white/75 hover:bg-white text-[var(--ink)] flex items-center gap-1 transition-colors cursor-pointer active:scale-95"
          title="Streak savers"
          aria-label={`${streakFreeze.tokensAvailable} streak savers left`}
        >
          <ShieldCheck className="size-3.5 stroke-[2.2]" />
          <span>
            {streakFreeze.tokensAvailable}{" "}
            {streakFreeze.tokensAvailable === 1 ? "saver" : "savers"}
          </span>
        </button>
      </div>

      {/* Active Slide Content */}
      <div className="min-h-[112px] flex flex-col justify-center">
        {activeSlide === 0 && (
          <div className="space-y-3">
            <div className="flex items-end justify-between gap-4">
              <div>
                <div className="font-heading text-[60px] leading-[1.05] tracking-[-0.02em] text-[var(--ink)] tabular-nums">
                  {dailyCompletionPercent}%
                </div>
                <p className="text-[14.5px] font-medium text-[var(--ink)]/75 mt-1.5">
                  {dueCount === 0
                    ? "No habits scheduled today."
                    : isConquered
                    ? "All done for today. Nice work!"
                    : `${completedCount} of ${dueCount} done today`}
                </p>
              </div>
              <div className="text-right pb-1 hidden sm:block">
                <div className="text-[12px] font-medium text-[var(--ink)]/60">This week</div>
                <div className="font-mono text-[15px] font-semibold text-[var(--ink)] tabular-nums">
                  {weeklyAveragePercent}% avg
                </div>
              </div>
            </div>

            {/* Clean capsule progress track */}
            <div className="w-full h-3 rounded-full bg-white/55 overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--ink)] transition-all duration-300 ease-out"
                style={{ width: `${Math.max(dailyCompletionPercent > 0 ? 4 : 0, Math.min(100, dailyCompletionPercent))}%` }}
              />
            </div>
          </div>
        )}

        {activeSlide === 1 && (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <div className="font-heading text-[52px] leading-[1.05] text-[var(--ink)] tabular-nums">
                {weeklyAveragePercent}%
              </div>
              <span className="text-[13.5px] font-medium text-[var(--ink)]/70">
                weekly average
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2 items-end h-11">
              {dayLabels.map((lbl, idx) => {
                const isFilled = idx < Math.round((weeklyAveragePercent / 100) * 7);
                return (
                  <div key={`week-${idx}`} className="flex flex-col items-center gap-1 h-full justify-end">
                    <div
                      className={cn(
                        "w-full rounded-full transition-all duration-300",
                        isFilled ? "h-6 bg-[var(--ink)]" : "h-3 bg-white/55"
                      )}
                    />
                    <span className="text-[11px] font-medium text-[var(--ink)]/70 leading-none">
                      {lbl}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeSlide === 2 && (
          <div className="space-y-2.5">
            <div className="flex items-baseline gap-2.5">
              <span className="font-heading text-[56px] leading-[1.05] text-[var(--ink)] tabular-nums">
                {longestStreakValue}
              </span>
              <span className="font-heading text-[26px] leading-none text-[var(--ink)]/75">
                days
              </span>
            </div>
            <div className="flex items-center gap-3 text-[13.5px] font-medium text-[var(--ink)]/75 flex-wrap">
              <span className="inline-flex items-center gap-1">
                <Flame className="size-4 text-[#E85A34] fill-[#E85A34]" />
                Best streak · goal {streakTarget}d
              </span>
              <span className="opacity-40">·</span>
              <span>{streakFreeze.tokensAvailable} savers ready</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Slide Switcher Pills */}
      <div className="flex items-center justify-between pt-3 mt-1 border-t border-[var(--ink)]/10">
        <div className="flex items-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setActiveSlide(idx);
              }}
              className={cn(
                "px-2.5 py-1 rounded-full text-[12px] font-semibold transition-all cursor-pointer",
                activeSlide === idx
                  ? "bg-[var(--ink)] text-[var(--canvas)]"
                  : "text-[var(--ink)]/60 hover:text-[var(--ink)] hover:bg-white/40"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        <span className="text-[12px] font-medium text-[var(--ink)]/65 tabular-nums">
          {longestStreakValue > 0 ? `🔥 ${longestStreakValue}d best` : "Start today"}
        </span>
      </div>
    </PastelCard>
  );
}

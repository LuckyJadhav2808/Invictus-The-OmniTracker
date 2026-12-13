"use client";

import { useState } from "react";
import { Flame, ShieldCheck, Wallet, Plus, CheckCircle2 } from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { StrobiCompanion, type StrobiState } from "@/components/mascot/StrobiCompanion";
import { NumberTicker } from "@/components/ui/number-ticker";
import { cn } from "@/lib/utils";

export interface TodayHeroPagerProps {
  userName?: string;
  completionPercent: number;
  completedCount: number;
  totalCount: number;
  streakDays: number;
  streakFreezeTokens: number;
  allHabitsConquered: boolean;
  remainingSafeToSpend: number;
  spentToday: number;
  dailySafeToSpend: number;
  currencySymbol: string;
  strobiState?: StrobiState;
  onOpenQuickExpense: () => void;
  onOpenShieldInfo?: () => void;
  className?: string;
}

type CockpitChannel = "conquest" | "cashflow" | "momentum";

const RULER_TICKS = 13;

/**
 * Unslopped Hardware Instrument Deck (TodayHeroPager)
 * - Single outer Neobrutalist chassis with 1px hairline internal dividers (zero nested rounded boxes)
 * - OLED/E-Ink focal screen with precision vernier scale & GPU-composited scaleX fill
 * - Victory Mode (#CEF431 surface flip) at 100% Conquest
 * - 3 flush tactile channel keycaps (PROG / SAFE / STREAK) with active LED indicator
 */
export function TodayHeroPager({
  userName,
  completionPercent = 0,
  completedCount = 0,
  totalCount = 0,
  streakDays = 0,
  streakFreezeTokens = 0,
  allHabitsConquered = false,
  remainingSafeToSpend = 0,
  spentToday = 0,
  dailySafeToSpend = 0,
  currencySymbol = "₹",
  strobiState = "idle",
  onOpenQuickExpense,
  onOpenShieldInfo,
  className,
}: TodayHeroPagerProps) {
  const [channel, setChannel] = useState<CockpitChannel>("conquest");

  const displayName = userName?.trim() ? userName.split(" ")[0] : "Friend";
  const clampedPercent = Math.min(100, Math.max(0, Math.round(completionPercent)));
  const isConquered = clampedPercent === 100 || allHabitsConquered;
  const isVictoryScreen = isConquered && channel === "conquest";

  const safeRemaining = Math.max(0, remainingSafeToSpend);
  const safePercent =
    dailySafeToSpend > 0
      ? Math.min(100, Math.max(0, Math.round((safeRemaining / dailySafeToSpend) * 100)))
      : safeRemaining > 0
      ? 100
      : 0;

  const streakCycleFilled =
    streakDays > 0 ? (streakDays % 7 === 0 ? 7 : streakDays % 7) : 0;
  const streakPercent = Math.min(
    100,
    Math.max(10, Math.round(((streakCycleFilled || 1) / 7) * 100))
  );

  const selectChannel = (next: CockpitChannel) => {
    if (next === channel) return;
    soundFX.playPop();
    setChannel(next);
  };

  const vernierRatio =
    channel === "conquest"
      ? clampedPercent / 100
      : channel === "cashflow"
      ? safePercent / 100
      : streakPercent / 100;

  const vernierColor = isVictoryScreen
    ? "bg-[#161514]"
    : channel === "conquest"
    ? "bg-[#03D26F]"
    : channel === "cashflow"
    ? "bg-sky-500"
    : "bg-amber-500";

  return (
    <section
      aria-label="Today Tactical Cockpit"
      className={cn(
        "w-full rounded-2xl border border-[#E8E5DF]/90 dark:border-[#2A2724] bg-white/90 dark:bg-[#1C1A18]/90 text-[#161514] dark:text-[#FAF8F5] shadow-xs overflow-hidden select-none",
        className
      )}
    >
      {/* Top Bezel Strip */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-b border-[#E8E5DF] dark:border-[#2A2724]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={cn(
              "size-2 rounded-full shrink-0",
              isConquered ? "bg-[#CEF431] ring-1 ring-[#161514]" : "bg-[#03D26F]"
            )}
          />
          <span className="font-heading font-black text-xs sm:text-sm uppercase tracking-wider truncate">
            TODAY · {displayName}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={cn(
              "px-1.5 py-0.5 rounded text-[10px] font-mono font-black uppercase tracking-wider",
              isConquered
                ? "bg-[#CEF431] text-[#161514]"
                : "bg-[#FAF8F5] dark:bg-[#252321] text-[#6B6B6B] dark:text-[#A8A29E]"
            )}
          >
            {isConquered ? "CONQUERED" : "ACTIVE"}
          </span>

          {streakFreezeTokens > 0 && (
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                onOpenShieldInfo?.();
              }}
              className="px-1.5 py-0.5 rounded border text-[10px] font-mono font-black flex items-center gap-1 cursor-pointer active:scale-95 transition-transform bg-[#DCFAE5] text-[#047857] border-[#047857]/30 dark:bg-[#03D26F]/20 dark:text-[#03D26F]"
              title="Cryo-Shield Vault details"
              aria-label={`Cryo-Shield Vault: ${streakFreezeTokens} shields active`}
            >
              <ShieldCheck className="size-3 stroke-[2.2]" />
              <span>{streakFreezeTokens}/2</span>
            </button>
          )}

          <StrobiCompanion
            state={isConquered ? "celebrate" : strobiState}
            gear="gladiator"
            size={26}
            streakDays={streakDays}
            className="shrink-0"
          />
        </div>
      </div>

      {/* Main Instrument Readout Screen (Flips to #CEF431 at 100% Conquest) */}
      <div
        className={cn(
          "px-4 py-4 transition-colors duration-200",
          isVictoryScreen
            ? "bg-[#CEF431] text-[#161514]"
            : "bg-transparent text-[#161514] dark:text-[#FAF8F5]"
        )}
      >
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest opacity-65 block">
              {channel === "conquest"
                ? isConquered
                  ? "DAY CONQUERED"
                  : "OBJECTIVES"
                : channel === "cashflow"
                ? "SAFE TO SPEND"
                : "MOMENTUM STREAK"}
            </span>

            <div className="font-mono font-black text-4xl sm:text-5xl tracking-tighter tabular-nums leading-none mt-1">
              {channel === "conquest" && (
                <NumberTicker value={clampedPercent} suffix="%" duration={320} />
              )}
              {channel === "cashflow" && (
                <NumberTicker
                  value={safeRemaining}
                  prefix={currencySymbol}
                  duration={320}
                />
              )}
              {channel === "momentum" && <span>{streakDays}d</span>}
            </div>
          </div>

          <div className="text-right shrink-0">
            {channel === "conquest" && (
              <span className="text-[11px] font-mono font-bold opacity-80 tabular-nums">
                {completedCount} OF {totalCount} DONE
              </span>
            )}
            {channel === "cashflow" && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  soundFX.vibrate(15);
                  onOpenQuickExpense();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#CEF431] text-[#161514] font-heading font-black text-xs shadow-xs active:scale-95 transition-transform cursor-pointer"
              >
                <Plus className="size-3.5 stroke-[2.5]" />
                <span>Expense</span>
              </button>
            )}
            {channel === "momentum" && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  onOpenShieldInfo?.();
                }}
                className="px-2 py-1 rounded-lg border border-[#047857]/30 bg-[#DCFAE5] dark:bg-[#03D26F]/20 text-[#047857] dark:text-[#03D26F] text-[11px] font-mono font-bold cursor-pointer active:scale-95 transition-transform"
              >
                {streakFreezeTokens} SHIELD{streakFreezeTokens === 1 ? "" : "S"}
              </button>
            )}
          </div>
        </div>

        {/* Precision Vernier Scale + GPU scaleX Fill */}
        <div className="mt-4 pt-1">
          <div className="flex justify-between items-end h-3" aria-hidden="true">
            {Array.from({ length: RULER_TICKS }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "w-px bg-current",
                  i % 4 === 0 ? "h-3 opacity-45" : "h-1.5 opacity-20"
                )}
              />
            ))}
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-current/10 overflow-hidden">
            <div
              className={cn(
                "h-full origin-left transition-transform duration-300 ease-out motion-reduce:transition-none",
                vernierColor
              )}
              style={{ transform: `scaleX(${vernierRatio})` }}
            />
          </div>
        </div>
      </div>

      {/* Flush 3-Keycap Channel Selector (Zero nested rounded boxes) */}
      <div
        role="tablist"
        aria-label="Today Telemetry Channels"
        className="grid grid-cols-3 divide-x divide-[#E8E5DF] dark:divide-[#2A2724] border-t border-[#E8E5DF] dark:border-[#2A2724]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={channel === "conquest"}
          onClick={() => selectChannel("conquest")}
          className={cn(
            "px-3 py-2.5 text-left transition-colors cursor-pointer active:bg-[#E8E5DF]/60 dark:active:bg-[#252321]",
            channel === "conquest"
              ? "bg-[#FAF8F5] dark:bg-[#252321]"
              : "hover:bg-[#FAF8F5]/60 dark:hover:bg-[#252321]/50"
          )}
        >
          <div className="flex items-center justify-between text-[10px] font-mono font-bold text-muted-foreground">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="size-3 text-[#03D26F]" />
              PROG
            </span>
            <span
              className={cn(
                "size-1.5 rounded-full",
                channel === "conquest" ? "bg-[#03D26F]" : "bg-transparent"
              )}
            />
          </div>
          <div className="font-mono font-black text-xs sm:text-sm tabular-nums mt-0.5">
            {completedCount}/{totalCount}
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={channel === "cashflow"}
          onClick={() => {
            if (channel === "cashflow") {
              soundFX.playPop();
              onOpenQuickExpense();
            } else {
              selectChannel("cashflow");
            }
          }}
          className={cn(
            "px-3 py-2.5 text-left transition-colors cursor-pointer active:bg-[#E8E5DF]/60 dark:active:bg-[#252321]",
            channel === "cashflow"
              ? "bg-[#FAF8F5] dark:bg-[#252321]"
              : "hover:bg-[#FAF8F5]/60 dark:hover:bg-[#252321]/50"
          )}
        >
          <div className="flex items-center justify-between text-[10px] font-mono font-bold text-muted-foreground">
            <span className="flex items-center gap-1">
              <Wallet className="size-3 text-sky-500" />
              SAFE
            </span>
            <span
              className={cn(
                "size-1.5 rounded-full",
                channel === "cashflow" ? "bg-sky-500" : "bg-transparent"
              )}
            />
          </div>
          <div className="font-mono font-black text-xs sm:text-sm tabular-nums mt-0.5 truncate">
            {currencySymbol}
            {safeRemaining.toLocaleString()}
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={channel === "momentum"}
          onClick={() => {
            if (channel === "momentum") {
              soundFX.playPop();
              onOpenShieldInfo?.();
            } else {
              selectChannel("momentum");
            }
          }}
          className={cn(
            "px-3 py-2.5 text-left transition-colors cursor-pointer active:bg-[#E8E5DF]/60 dark:active:bg-[#252321]",
            channel === "momentum"
              ? "bg-[#FAF8F5] dark:bg-[#252321]"
              : "hover:bg-[#FAF8F5]/60 dark:hover:bg-[#252321]/50"
          )}
        >
          <div className="flex items-center justify-between text-[10px] font-mono font-bold text-muted-foreground">
            <span className="flex items-center gap-1">
              <Flame className="size-3 text-amber-500 fill-amber-500" />
              STREAK
            </span>
            <span
              className={cn(
                "size-1.5 rounded-full",
                channel === "momentum" ? "bg-amber-500" : "bg-transparent"
              )}
            />
          </div>
          <div className="font-mono font-black text-xs sm:text-sm tabular-nums mt-0.5">
            {streakDays}d
          </div>
        </button>
      </div>
    </section>
  );
}

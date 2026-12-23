"use client";

import { useState } from "react";
import { Sparkles, Zap, Trophy, Flame } from "lucide-react";
import { StrobiCompanion, type StrobiState, type StrobiGear } from "./StrobiCompanion";
import { cn } from "@/lib/utils";
import { soundFX } from "@/components/shared/SoundFX";

export interface StrobiPartnerStageProps {
  state?: StrobiState;
  gear?: StrobiGear;
  size?: number; // Default 84px
  moodBadge?: string;
  quip?: string;
  subtitle?: string;
  streakDays?: number;
  onClick?: () => void;
  className?: string;
}

const DEFAULT_QUIPS: Record<StrobiGear, string[]> = {
  gladiator: [
    "Win the day with small, steady steps.",
    "One habit checked changes the whole rhythm.",
    "Keep it calm, keep it consistent.",
    "Pick one focus block and let it flow.",
  ],
  fitness: [
    "Showing up beats chasing a perfect workout.",
    "Your streak is built one rep at a time.",
    "Warm up, breathe, and enjoy the session.",
    "Small daily effort compounds faster than you think.",
  ],
  tasks: [
    "Start with the smallest task to build momentum.",
    "Clear checklist, quieter mind.",
    "One priority finished beats ten half-started.",
  ],
  study: [
    "Twenty-five minutes of quiet focus goes a long way.",
    "Active recall beats rereading every time.",
    "Mute the noise and protect this block.",
  ],
  money: [
    "Every small save buys you breathing room.",
    "Stay close to your daily pace — no stress.",
    "Mindful spending beats rigid budgets.",
  ],
  none: [
    "One small step right now beats a perfect plan later.",
    "Your streak is growing. Keep it steady.",
    "Consistency is quiet magic.",
    "Progress over perfection, every day.",
  ],
};

/**
 * Warm Minimal Tactile Strobi Partner Stage
 * - Zero thick black borders, zero hard offset shadows, zero neon lime
 * - Crisp rounded pastel card with die-cut sticker Strobi at center stage
 */
export function StrobiPartnerStage({
  state = "idle",
  gear = "fitness",
  size = 84,
  moodBadge,
  quip,
  streakDays = 0,
  onClick,
  className,
}: StrobiPartnerStageProps) {
  const [quipCycle, setQuipCycle] = useState(0);

  const gearQuipList = DEFAULT_QUIPS[gear] || DEFAULT_QUIPS.fitness;
  const currentQuip = quip || gearQuipList[quipCycle % gearQuipList.length];

  const handleStageClick = () => {
    soundFX.playBotChirp("happy");
    soundFX.vibrate(18);
    setQuipCycle((prev) => prev + 1);
    if (onClick) onClick();
  };

  const isCelebratory = state === "celebrate";
  const isFiery = state === "fire" || streakDays >= 3;

  const defaultMoodBadge = isCelebratory
    ? "All done"
    : isFiery
    ? `${streakDays}d streak`
    : state === "focus"
    ? "Deep focus"
    : state === "sleep"
    ? "Resting"
    : "Ready";

  return (
    <div
      onClick={handleStageClick}
      role="region"
      aria-label="Strobi Companion Stage"
      className={cn(
        "relative rounded-[24px] p-5 bg-white dark:bg-[#24211E] text-[#1B1917] dark:text-[#FAF7F2] shadow-[0_8px_24px_rgba(27,25,23,0.06)] flex flex-col items-center justify-between gap-4 transition-transform duration-150 cursor-pointer group hover:-translate-y-0.5 active:scale-[0.99] select-none",
        className
      )}
    >
      {/* Top Status Row */}
      <div className="flex items-center justify-between w-full gap-2">
        <span
          className={cn(
            "text-[11.5px] font-semibold px-3 py-1 rounded-full inline-flex items-center gap-1.5",
            isCelebratory
              ? "bg-[var(--pastel-mint)] text-[#1B1917]"
              : isFiery
              ? "bg-[var(--pastel-butter)] text-[#1B1917]"
              : "bg-[#EFECE6] dark:bg-white/10 text-[#1B1917] dark:text-[#FAF7F2]"
          )}
        >
          {isCelebratory ? (
            <Trophy className="size-3.5 stroke-[2]" />
          ) : isFiery ? (
            <Flame className="size-3.5 stroke-[2]" />
          ) : (
            <Zap className="size-3.5 stroke-[2]" />
          )}
          <span>{moodBadge || defaultMoodBadge}</span>
        </span>

        <span className="text-[11.5px] font-medium text-[#6F6A62] dark:text-[#A39D94] inline-flex items-center gap-1 group-hover:text-[#1B1917] dark:group-hover:text-[#FAF7F2] transition-colors">
          <Sparkles className="size-3" />
          <span>Tap Strobi</span>
        </span>
      </div>

      {/* Center Stage: Live Die-Cut Sticker Strobi */}
      <div className="py-1 flex items-center justify-center">
        <StrobiCompanion
          state={state}
          gear={gear}
          size={size}
          streakDays={streakDays}
          onClick={handleStageClick}
        />
      </div>

      {/* Soft Speech Bubble Card */}
      <div className="w-full rounded-[18px] bg-[#FAF7F2] dark:bg-[#171513] px-4 py-3 text-center">
        <p className="text-[13.5px] font-medium text-[#1B1917] dark:text-[#FAF7F2] leading-snug">
          &ldquo;{currentQuip}&rdquo;
        </p>
      </div>
    </div>
  );
}

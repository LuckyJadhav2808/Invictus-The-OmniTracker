"use client";

import { useRouter } from "next/navigation";
import { BarChart2, Utensils, CheckSquare, Moon } from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import { PASTEL_BG_CLASSES, type PastelTone } from "@/components/design";

export interface DoorTileRowProps {
  waterAmount?: number;
  waterTarget?: number;
  bodyWeight?: string;
  bodyAge?: string;
  onOpenNewHabit?: () => void;
  onOpenGym?: () => void;
  onOpenNutrition?: () => void;
  onOpenStats?: () => void;
  onOpenWater?: () => void;
  onOpenBodyProfile?: () => void;
  onOpenReminders?: () => void;
  onOpenRecovery?: () => void;
  className?: string;
}

interface PastelDoorItem {
  id: string;
  label: string;
  value: string;
  tone: PastelTone;
  emoji: string;
  icon: React.ElementType;
  onClick: () => void;
  title: string;
  cardClass?: string;
}

export function DoorTileRow({
  waterAmount = 0,
  waterTarget = 2000,
  onOpenNutrition,
  onOpenStats,
  onOpenWater,
  onOpenRecovery,
  className,
}: DoorTileRowProps) {
  const router = useRouter();

  const tiles: PastelDoorItem[] = [
    {
      id: "stats",
      label: "Stats",
      value: "Trends & streaks",
      tone: "lavender",
      emoji: "📈",
      icon: BarChart2,
      onClick: onOpenStats || (() => router.push("/goals/analytics")),
      title: "Habit trends, calendar & streaks",
    },
    {
      id: "diet",
      label: "Diet",
      value: "Meals & macros",
      tone: "butter",
      emoji: "🥗",
      icon: Utensils,
      onClick: onOpenNutrition || (() => router.push("/goals/nutrition")),
      title: "Daily meals and macro targets",
    },
    {
      id: "water",
      label: "Water",
      value: `${waterAmount}/${waterTarget} ml`,
      tone: "sky",
      emoji: "💧",
      icon: CheckSquare,
      onClick: onOpenWater || (() => router.push("/goals/habits")),
      title: "Quick water logging",
      cardClass: "bg-white",
    },
    {
      id: "recovery",
      label: "Sleep",
      value: "Rest & mood",
      tone: "coral",
      emoji: "🌙",
      icon: Moon,
      onClick: onOpenRecovery || (() => router.push("/goals/recovery")),
      title: "Sleep quality and daily journal",
    },
  ];

  return (
    <div className={cn("grid grid-cols-2 sm:grid-cols-4 gap-3", className)}>
      {tiles.map((tile, idx) => {
        const tilt = idx % 2 === 0 ? -5 : 6;
        return (
          <button
            key={tile.id}
            type="button"
            title={tile.title}
            onClick={() => {
              soundFX.playPop();
              soundFX.vibrate(10);
              tile.onClick();
            }}
            className={cn(
              "relative rounded-[24px] p-4 text-left text-[var(--ink)] transition-transform duration-150 ease-out active:scale-[0.97] cursor-pointer overflow-visible min-h-[96px] flex flex-col justify-between",
              tile.cardClass || PASTEL_BG_CLASSES[tile.tone]
            )}
          >
            <span
              aria-hidden="true"
              style={{ transform: `rotate(${tilt}deg)` }}
              className="absolute -top-2.5 right-3 size-9 rounded-[12px] bg-white ring-[3px] ring-white sticker-cut flex items-center justify-center text-lg select-none"
            >
              {tile.emoji}
            </span>

            <span className="font-heading text-[22px] leading-none tracking-[-0.01em] pr-8">
              {tile.label}
            </span>
            <span className="text-[12.5px] font-medium text-[var(--ink)]/70 leading-tight mt-2">
              {tile.value}
            </span>
          </button>
        );
      })}
    </div>
  );
}

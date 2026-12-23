"use client";

import React from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  StrobiCompanion,
  type StrobiGear,
  type StrobiState,
} from "@/components/mascot/StrobiCompanion";
import type { MascotExpression } from "@/store/mascot-store";

export type StrobiToastTone =
  | "today"
  | "habits"
  | "tasks"
  | "money"
  | "success"
  | "info"
  | "warning"
  | "error";

export interface StrobiToastAction {
  label: string;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

export interface StrobiToastCardProps {
  toastId: string | number;
  title: string;
  description?: string;
  quip?: string;
  tone?: StrobiToastTone;
  gear?: StrobiGear;
  state?: StrobiState;
  expression?: MascotExpression;
  action?: StrobiToastAction;
}

const TONE_META: Record<
  StrobiToastTone,
  {
    label: string;
    pillBg: string;
    defaultState: StrobiState;
    defaultGear: StrobiGear;
    defaultExpression: MascotExpression;
    bubbleBg: string;
  }
> = {
  today: {
    label: "Strobi",
    pillBg: "bg-[var(--pastel-gold)]",
    defaultState: "idle",
    defaultGear: "gladiator",
    defaultExpression: "joy",
    bubbleBg: "bg-[#FFFFFF] dark:bg-[#24211E]",
  },
  habits: {
    label: "Strobi · Habits",
    pillBg: "bg-[var(--pastel-sky)]",
    defaultState: "fire",
    defaultGear: "fitness",
    defaultExpression: "fire",
    bubbleBg: "bg-[#FFFFFF] dark:bg-[#24211E]",
  },
  tasks: {
    label: "Strobi · Tasks",
    pillBg: "bg-[var(--pastel-coral)]",
    defaultState: "focus",
    defaultGear: "tasks",
    defaultExpression: "scholar",
    bubbleBg: "bg-[#FFFFFF] dark:bg-[#24211E]",
  },
  money: {
    label: "Strobi · Money",
    pillBg: "bg-[var(--pastel-mint)]",
    defaultState: "celebrate",
    defaultGear: "money",
    defaultExpression: "joy",
    bubbleBg: "bg-[#FFFFFF] dark:bg-[#24211E]",
  },
  success: {
    label: "Strobi",
    pillBg: "bg-[var(--pastel-mint)]",
    defaultState: "celebrate",
    defaultGear: "gladiator",
    defaultExpression: "joy",
    bubbleBg: "bg-[#FFFFFF] dark:bg-[#24211E]",
  },
  info: {
    label: "Strobi",
    pillBg: "bg-[var(--pastel-lavender)]",
    defaultState: "idle",
    defaultGear: "gladiator",
    defaultExpression: "zen",
    bubbleBg: "bg-[#FFFFFF] dark:bg-[#24211E]",
  },
  warning: {
    label: "Heads up",
    pillBg: "bg-[var(--pastel-butter)]",
    defaultState: "idle",
    defaultGear: "gladiator",
    defaultExpression: "wink",
    bubbleBg: "bg-[#FFFFFF] dark:bg-[#24211E]",
  },
  error: {
    label: "Strobi",
    pillBg: "bg-[var(--pastel-coral)]",
    defaultState: "sleep",
    defaultGear: "none",
    defaultExpression: "zen",
    bubbleBg: "bg-[#FFFFFF] dark:bg-[#24211E]",
  },
};

export function StrobiToastCard({
  toastId,
  title,
  description,
  quip,
  tone = "today",
  gear,
  state,
  expression,
  action,
}: StrobiToastCardProps) {
  const meta = TONE_META[tone] || TONE_META.today;
  const resolvedState = state || meta.defaultState;
  const resolvedGear = gear || meta.defaultGear;
  const resolvedExpression = expression || meta.defaultExpression;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-end gap-2.5 w-[min(calc(100vw-24px),400px)] pointer-events-auto select-none"
    >
      {/* Left: Live Die-Cut Sticker Strobi Avatar */}
      <div className="shrink-0 mb-0.5">
        <StrobiCompanion
          size={44}
          state={resolvedState}
          gear={resolvedGear}
          expression={resolvedExpression}
          showAura={tone === "money" || tone === "success"}
          interactive={false}
        />
      </div>

      {/* Right: Warm Minimal Speech Bubble from Strobi */}
      <div
        className={cn(
          "relative flex-1 min-w-0 rounded-[22px] rounded-bl-[8px] px-4 py-3",
          "shadow-[0_14px_34px_rgba(27,25,23,0.14)]",
          "text-[#1B1917] dark:text-[#FAF7F2]",
          meta.bubbleBg
        )}
      >
        {/* Subtle Speech Bubble Tail */}
        <span
          aria-hidden="true"
          className={cn(
            "absolute -left-1.5 bottom-3 size-3.5 rotate-45 rounded-[3px]",
            meta.bubbleBg
          )}
        />

        <div className="relative flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            {/* Sender Micro-Pill */}
            <span
              className={cn(
                "inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold tracking-[0.01em] text-[#1B1917] leading-none",
                meta.pillBg
              )}
            >
              {meta.label}
            </span>

            {/* Main Message */}
            <p className="text-[13.5px] font-semibold leading-snug text-[#1B1917] dark:text-[#FAF7F2]">
              {title}
            </p>

            {/* Optional Description / Companion Quip */}
            {(description || quip) && (
              <p className="text-[12px] leading-snug text-[#6F6A62] dark:text-[#A39D94]">
                {description}
                {description && quip ? " · " : ""}
                {quip ? <span className="italic">{quip}</span> : null}
              </p>
            )}

            {/* Optional Action Pill */}
            {action && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    action.onClick(e);
                    toast.dismiss(toastId);
                  }}
                  className="h-7 px-3 rounded-full bg-[#1B1917] dark:bg-[#FAF7F2] text-[#FAF7F2] dark:text-[#1B1917] text-[11.5px] font-semibold hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  {action.label}
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => toast.dismiss(toastId)}
            aria-label="Dismiss notification"
            className="size-6 rounded-full hover:bg-[#EFECE6] dark:hover:bg-white/10 flex items-center justify-center text-[#A39D94] hover:text-[#1B1917] dark:hover:text-[#FAF7F2] transition-colors shrink-0 cursor-pointer"
          >
            <X className="size-3.5 stroke-[2.2]" />
          </button>
        </div>
      </div>
    </div>
  );
}

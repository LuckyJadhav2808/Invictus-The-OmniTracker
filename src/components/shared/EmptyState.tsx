"use client";

import { type LucideIcon } from "lucide-react";
import { StrobiCompanion, type StrobiGear } from "@/components/mascot/StrobiCompanion";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  Icon?: LucideIcon;
  ctaText?: string;
  onCtaClick?: () => void;
  secondaryCtaText?: string;
  onSecondaryCtaClick?: () => void;
  iconBgClass?: string;
  iconColorClass?: string;
  showMascot?: boolean;
  mascotGear?: StrobiGear;
  mascotQuip?: string;
  className?: string;
}

/**
 * Reference-faithful Warm Minimal Empty State:
 * Zero thick borders, zero hard shadows, zero neon lime.
 * Shows tilted pastel sticker trio (or Strobi sticker), bold Anton headline,
 * warm subtitle, and a solid charcoal pill CTA.
 */
export function EmptyState({
  title,
  description,
  Icon,
  ctaText,
  onCtaClick,
  secondaryCtaText,
  onSecondaryCtaClick,
  iconBgClass = "bg-[var(--pastel-gold)]",
  iconColorClass = "text-[var(--ink)]",
  showMascot = false,
  mascotGear = "gladiator",
  mascotQuip,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center px-6 py-10 sm:py-12 rounded-[28px] bg-[var(--surface)] space-y-5 my-2 transition-colors select-none",
        className
      )}
    >
      {showMascot ? (
        <div className="flex flex-col items-center space-y-3">
          {/* Playful Overlapping Pastel Sticker Trio */}
          <div className="relative flex items-center justify-center gap-2 py-2">
            <span
              aria-hidden="true"
              className="size-14 rounded-[18px] bg-[var(--pastel-gold)] flex items-center justify-center -rotate-8 translate-y-2"
            >
              <span className="size-10 rounded-[12px] bg-white ring-[3px] ring-white sticker-cut flex items-center justify-center text-xl">
                ☀️
              </span>
            </span>

            <span className="relative z-10 size-18 rounded-[22px] bg-[var(--pastel-coral)] flex items-center justify-center -translate-y-2">
              <span className="size-14 rounded-[16px] bg-white ring-[3px] ring-white sticker-cut flex items-center justify-center">
                <StrobiCompanion
                  size={44}
                  gear={mascotGear}
                  showGear={mascotGear !== "none"}
                  showAura={false}
                />
              </span>
            </span>

            <span
              aria-hidden="true"
              className="size-14 rounded-[18px] bg-[var(--pastel-sky)] flex items-center justify-center rotate-8 translate-y-2"
            >
              <span className="size-10 rounded-[12px] bg-white ring-[3px] ring-white sticker-cut flex items-center justify-center text-xl">
                🫧
              </span>
            </span>
          </div>

          {mascotQuip && (
            <p className="max-w-xs text-[13.5px] font-medium text-[var(--ink-muted)] leading-snug">
              {mascotQuip}
            </p>
          )}
        </div>
      ) : Icon ? (
        <div
          className={cn(
            "size-16 rounded-[20px] flex items-center justify-center -rotate-3 sticker-cut",
            iconBgClass
          )}
        >
          <Icon className={cn("size-7 stroke-[2.2]", iconColorClass)} />
        </div>
      ) : null}

      <div className="space-y-1.5 max-w-xs">
        <h4 className="font-heading text-[34px] leading-[1.05] tracking-[-0.02em] text-[var(--ink)]">
          {title}
        </h4>
        <p className="text-[14.5px] font-normal text-[var(--ink-muted)] leading-relaxed">
          {description}
        </p>
      </div>

      {(ctaText || secondaryCtaText) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1 w-full max-w-xs">
          {ctaText && onCtaClick && (
            <button
              type="button"
              onClick={onCtaClick}
              className="w-full sm:w-auto min-w-[200px] h-13 rounded-full bg-[var(--ink)] text-[var(--canvas)] font-semibold text-[15.5px] px-7 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{ctaText}</span>
            </button>
          )}

          {secondaryCtaText && onSecondaryCtaClick && (
            <button
              type="button"
              onClick={onSecondaryCtaClick}
              className="rounded-full bg-[var(--surface-recessed)] text-[var(--ink)] font-semibold text-[14px] px-5 py-2.5 hover:bg-[var(--surface-hover)] active:scale-[0.98] transition-all cursor-pointer"
            >
              {secondaryCtaText}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

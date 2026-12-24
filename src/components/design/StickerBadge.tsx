"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface StickerBadgeProps {
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  tilt?: number;
  className?: string;
  interactive?: boolean;
  label?: string;
}

const SIZE_CLASSES: Record<NonNullable<StickerBadgeProps["size"]>, string> = {
  sm: "size-11 text-xl rounded-[14px] ring-[3px]",
  md: "size-14 text-2xl rounded-[18px] ring-[4px]",
  lg: "size-[72px] text-4xl rounded-[22px] ring-[5px]",
  xl: "size-24 text-5xl rounded-[28px] ring-[6px]",
};

/**
 * Die-cut white-outlined vinyl sticker badge.
 * Used on pastel hero cards, empty state trios, and detail headers.
 */
export function StickerBadge({
  children,
  size = "md",
  tilt = 0,
  className,
  interactive = false,
  label,
}: StickerBadgeProps) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        transform: tilt ? `rotate(${tilt}deg)` : undefined,
      }}
      className={cn(
        "inline-flex items-center justify-center bg-surface dark:bg-[#FAF7F2] ring-white dark:ring-[#FAF7F2] sticker-cut select-none shrink-0",
        SIZE_CLASSES[size],
        interactive &&
          "transition-transform duration-200 ease-out hover:scale-105 active:scale-95",
        className
      )}
    >
      {children}
    </span>
  );
}

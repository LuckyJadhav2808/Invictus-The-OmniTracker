"use client";

import React from "react";
import { cn } from "@/lib/utils";

export type PastelTone =
  | "gold"
  | "coral"
  | "sky"
  | "mint"
  | "lavender"
  | "butter"
  | "rose";

export const PASTEL_BG_CLASSES: Record<PastelTone, string> = {
  gold: "bg-[var(--pastel-gold)]",
  coral: "bg-[var(--pastel-coral)]",
  sky: "bg-[var(--pastel-sky)]",
  mint: "bg-[var(--pastel-mint)]",
  lavender: "bg-[var(--pastel-lavender)]",
  butter: "bg-[var(--pastel-butter)]",
  rose: "bg-[var(--pastel-rose)]",
};

export interface PastelCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: PastelTone;
  sticker?: React.ReactNode;
  stickerTilt?: number;
  interactive?: boolean;
  children: React.ReactNode;
}

/**
 * Borderless sunlit matte pastel hero/domain card.
 * Zero outline borders, zero hard offset shadows.
 * Optional corner-popping sticker breaks the top-right edge.
 */
export function PastelCard({
  tone = "gold",
  sticker,
  stickerTilt = 8,
  interactive = false,
  className,
  children,
  ...props
}: PastelCardProps) {
  return (
    <div
      className={cn(
        "relative rounded-[28px] p-5 text-[var(--ink)] transition-transform duration-150 ease-out",
        PASTEL_BG_CLASSES[tone],
        interactive && "cursor-pointer active:scale-[0.985]",
        className
      )}
      {...props}
    >
      {sticker && (
        <div
          className="pointer-events-none absolute -top-5 -right-1 z-10 select-none"
          style={{ transform: `rotate(${stickerTilt}deg)` }}
        >
          {sticker}
        </div>
      )}
      {children}
    </div>
  );
}

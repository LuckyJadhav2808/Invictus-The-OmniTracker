"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface ProgressJarProps {
  filled: number;
  goal: number;
  label?: string;
  color?: string;
  size?: "sm" | "md";
  className?: string;
}

const MARBLE_PALETTE = [
  "#E6BA62",
  "#F2A79A",
  "#67C7E4",
  "#8FD1A2",
  "#C5B4E3",
  "#F3D87B",
  "#EFA8C4",
];

/**
 * Playful hand-drawn mason jar filling with pastel marbles.
 * Used for Habit History ("Jars") and Savings Vault goals.
 */
export function ProgressJar({
  filled,
  goal,
  label,
  color,
  size = "md",
  className,
}: ProgressJarProps) {
  const safeGoal = Math.max(1, goal);
  const clamped = Math.max(0, Math.min(filled, safeGoal));
  const maxVisibleMarbles = 18;
  const visibleCount = Math.round((clamped / safeGoal) * maxVisibleMarbles);
  const width = size === "sm" ? 72 : 96;
  const height = size === "sm" ? 96 : 128;

  // Deterministic marble positions stacked from bottom up
  const marbles = Array.from({ length: visibleCount }, (_, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const offset = row % 2 === 1 ? 6 : 0;
    const cx = 30 + col * 19 + offset - (row % 2 === 1 ? 3 : 0);
    const cy = 104 - row * 13;
    const fill = color || MARBLE_PALETTE[i % MARBLE_PALETTE.length];
    return { cx, cy, fill, key: i };
  });

  return (
    <div className={cn("inline-flex flex-col items-center gap-1.5", className)}>
      <svg
        width={width}
        height={height}
        viewBox="0 0 100 130"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label={label ? `${label}: ${clamped} of ${safeGoal}` : `${clamped} of ${safeGoal}`}
      >
        {/* Jar Lid */}
        <rect
          x="28"
          y="8"
          width="44"
          height="10"
          rx="4"
          fill="#8E795A"
          stroke="#5E4D36"
          strokeWidth="2.2"
        />
        {/* Jar Glass Body */}
        <path
          d="M28 18 L72 18 L72 25 C78 29 84 36 84 46 L84 108 C84 116 77 122 68 122 L32 122 C23 122 16 116 16 108 L16 46 C16 36 22 29 28 25 Z"
          fill="rgba(255,255,255,0.72)"
          stroke="#6A5A42"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Glass Shine */}
        <path
          d="M26 48 L26 98"
          stroke="rgba(255,255,255,0.85)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Stacked Pastel Marbles */}
        {marbles.map((m) => (
          <circle
            key={m.key}
            cx={m.cx}
            cy={m.cy}
            r="8"
            fill={m.fill}
            stroke="rgba(27,25,23,0.12)"
            strokeWidth="1.2"
          />
        ))}
      </svg>
      {label && (
        <span className="text-[12px] font-medium text-[var(--ink-muted)] text-center leading-tight">
          {label}
        </span>
      )}
    </div>
  );
}

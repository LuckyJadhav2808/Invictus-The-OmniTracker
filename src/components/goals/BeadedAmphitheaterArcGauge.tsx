"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export interface BeadedAmphitheaterArcGaugeProps {
  todayPercent: number; // 0 - 100
  weekPercent?: number; // 0 - 100
  streakPercent?: number; // 0 - 100
  className?: string;
  size?: "sm" | "md" | "lg" | "hero";
}

export interface DotPoint {
  x: number;
  y: number;
  isFilled: boolean;
  index: number;
}

type RingFocus = "today" | "week" | "streak" | null;

export function calculateArcDots(
  cx: number,
  cy: number,
  radius: number,
  count: number,
  percent: number,
  startAngle = 200,
  totalSweep = 220
): DotPoint[] {
  const dots: DotPoint[] = [];
  const filledCount = Math.round((percent / 100) * count);

  for (let i = 0; i < count; i++) {
    const fraction = count > 1 ? i / (count - 1) : 0;
    const angleDeg = startAngle - fraction * totalSweep;
    const angleRad = (angleDeg * Math.PI) / 180;

    const x = cx + radius * Math.cos(angleRad);
    const y = cy - radius * Math.sin(angleRad);

    dots.push({
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      isFilled: i < filledCount,
      index: i,
    });
  }
  return dots;
}

function buildTrackArcPath(cx: number, cy: number, radius: number, startAngle = 200, totalSweep = 220) {
  const startRad = (startAngle * Math.PI) / 180;
  const endRad = ((startAngle - totalSweep) * Math.PI) / 180;
  const x0 = cx + radius * Math.cos(startRad);
  const y0 = cy - radius * Math.sin(startRad);
  const x1 = cx + radius * Math.cos(endRad);
  const y1 = cy - radius * Math.sin(endRad);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${radius} ${radius} 0 1 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

const CX = 170;
const CY = 152;
const OUTER_TRACK = buildTrackArcPath(CX, CY, 126);
const MIDDLE_TRACK = buildTrackArcPath(CX, CY, 104);
const INNER_TRACK = buildTrackArcPath(CX, CY, 82);

export function BeadedAmphitheaterArcGauge({
  todayPercent = 0,
  weekPercent = 75,
  streakPercent = 50,
  className,
}: BeadedAmphitheaterArcGaugeProps) {
  const [focusedRing, setFocusedRing] = useState<RingFocus>(null);

  const clampedToday = Math.max(0, Math.min(100, Math.round(todayPercent)));
  const clampedWeek = Math.max(0, Math.min(100, Math.round(weekPercent)));
  const clampedStreak = Math.max(0, Math.min(100, Math.round(streakPercent)));

  const outerDots = useMemo(
    () => calculateArcDots(CX, CY, 126, 21, clampedToday),
    [clampedToday]
  );
  const middleDots = useMemo(
    () => calculateArcDots(CX, CY, 104, 17, clampedWeek),
    [clampedWeek]
  );
  const innerDots = useMemo(
    () => calculateArcDots(CX, CY, 82, 13, clampedStreak),
    [clampedStreak]
  );

  const isConquered = clampedToday === 100;

  const activeValue =
    focusedRing === "week"
      ? clampedWeek
      : focusedRing === "streak"
      ? clampedStreak
      : clampedToday;

  const activeLabel =
    focusedRing === "week"
      ? "% WEEK"
      : focusedRing === "streak"
      ? "% STREAK"
      : isConquered
      ? "CONQUERED 🏆"
      : "% TODAY";

  const toggleFocus = (ring: Exclude<RingFocus, null>) => {
    setFocusedRing((prev) => (prev === ring ? null : ring));
  };

  return (
    <div
      className={cn(
        "relative w-full flex flex-col items-center justify-center select-none py-1",
        className
      )}
    >
      <div className="relative w-full max-w-[360px]">
        <svg
          viewBox="0 0 340 190"
          className="w-full h-auto overflow-visible"
          aria-label={`Habits completion gauge: ${clampedToday}% today, ${clampedWeek}% week, ${clampedStreak}% streak`}
          role="img"
        >
          {/* Subtle Recessed Amphitheater Track Rails (Zero filter overhead) */}
          <g fill="none" strokeLinecap="round" className="text-[#161514] dark:text-[#FAF8F5]">
            <path d={OUTER_TRACK} stroke="currentColor" strokeOpacity={0.07} strokeWidth={11} />
            <path d={MIDDLE_TRACK} stroke="currentColor" strokeOpacity={0.06} strokeWidth={9.5} />
            <path d={INNER_TRACK} stroke="currentColor" strokeOpacity={0.05} strokeWidth={8} />
            {isConquered && (
              <path
                d={OUTER_TRACK}
                stroke="#CEF431"
                strokeOpacity={0.28}
                strokeWidth={14}
              />
            )}
          </g>

          {/* 1. Outer Arc: Today's Completion (Electric Lime #CEF431) */}
          <g
            className={cn(
              "transition-opacity duration-200 motion-reduce:transition-none",
              focusedRing && focusedRing !== "today" ? "opacity-25" : "opacity-100"
            )}
          >
            {outerDots.map((dot) => (
              <circle
                key={`outer-${dot.index}`}
                cx={dot.x}
                cy={dot.y}
                r={4.8}
                fill={dot.isFilled ? "#CEF431" : "rgba(150, 150, 150, 0.22)"}
                stroke={dot.isFilled ? "#161514" : "rgba(150, 150, 150, 0.12)"}
                strokeWidth={dot.isFilled ? (isConquered ? 1.6 : 1.25) : 0.8}
                className="motion-reduce:transition-none"
                style={{
                  transformBox: "fill-box",
                  transformOrigin: "center",
                  transform: dot.isFilled ? "scale(1.12)" : "scale(0.84)",
                  transition: `transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1) ${dot.index * 10}ms`,
                }}
              />
            ))}
          </g>

          {/* 2. Middle Arc: Weekly Consistency (Malachite Emerald #03D26F) */}
          <g
            className={cn(
              "transition-opacity duration-200 motion-reduce:transition-none",
              focusedRing && focusedRing !== "week" ? "opacity-25" : "opacity-100"
            )}
          >
            {middleDots.map((dot) => (
              <circle
                key={`middle-${dot.index}`}
                cx={dot.x}
                cy={dot.y}
                r={4.2}
                fill={dot.isFilled ? "#03D26F" : "rgba(150, 150, 150, 0.18)"}
                stroke={dot.isFilled ? "#161514" : "rgba(150, 150, 150, 0.08)"}
                strokeWidth={dot.isFilled ? 1.2 : 0.8}
                className="motion-reduce:transition-none"
                style={{
                  transformBox: "fill-box",
                  transformOrigin: "center",
                  transform: dot.isFilled ? "scale(1.1)" : "scale(0.82)",
                  transition: `transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1) ${dot.index * 10}ms`,
                }}
              />
            ))}
          </g>

          {/* 3. Inner Arc: Streak Momentum (Amber #F59E0B) */}
          <g
            className={cn(
              "transition-opacity duration-200 motion-reduce:transition-none",
              focusedRing && focusedRing !== "streak" ? "opacity-25" : "opacity-100"
            )}
          >
            {innerDots.map((dot) => (
              <circle
                key={`inner-${dot.index}`}
                cx={dot.x}
                cy={dot.y}
                r={3.5}
                fill={dot.isFilled ? "#F59E0B" : "rgba(150, 150, 150, 0.16)"}
                stroke={dot.isFilled ? "#161514" : "rgba(150, 150, 150, 0.08)"}
                strokeWidth={dot.isFilled ? 1.0 : 0.8}
                className="motion-reduce:transition-none"
                style={{
                  transformBox: "fill-box",
                  transformOrigin: "center",
                  transform: dot.isFilled ? "scale(1.1)" : "scale(0.8)",
                  transition: `transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1) ${dot.index * 10}ms`,
                }}
              />
            ))}
          </g>

          {/* Center Primary Telemetry Display */}
          <g className="select-none">
            <text
              x={CX}
              y={CY - 12}
              textAnchor="middle"
              fill="currentColor"
              className={cn(
                "font-mono font-black tracking-tighter transition-colors select-none",
                focusedRing === "week"
                  ? "fill-[#03D26F] text-[#03D26F]"
                  : focusedRing === "streak"
                  ? "fill-[#F59E0B] text-[#F59E0B]"
                  : isConquered
                  ? "fill-[#CEF431] text-[#CEF431]"
                  : "fill-[#161514] text-[#161514] dark:fill-[#FAF8F5] dark:text-[#FAF8F5]"
              )}
              style={{ fontSize: "58px", fontWeight: 900 }}
            >
              {activeValue}
            </text>
            <text
              x={CX}
              y={CY + 16}
              textAnchor="middle"
              fill="currentColor"
              className={cn(
                "font-mono font-black uppercase tracking-widest transition-colors select-none",
                focusedRing === null && isConquered
                  ? "fill-[#03D26F] text-[#03D26F]"
                  : "fill-[#8C8882] text-[#8C8882] dark:fill-[#A8A29E] dark:text-[#A8A29E]"
              )}
              style={{
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "0.18em",
              }}
            >
              {activeLabel}
            </text>
          </g>
        </svg>
      </div>

      {/* Interactive Ring Inspection Pills (Tap to isolate Today / Week / Streak) */}
      <div className="flex items-center justify-center gap-1.5 mt-1">
        <button
          type="button"
          onClick={() => toggleFocus("today")}
          aria-pressed={focusedRing === "today"}
          className={cn(
            "px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer",
            focusedRing === "today"
              ? "bg-[#CEF431] text-[#161514] border-[#161514] shadow-[1.5px_1.5px_0px_0px_#161514]"
              : "bg-white/80 dark:bg-[#1C1A18]/80 text-[#6B6B6B] dark:text-[#A8A29E] border-[#E8E5DF] dark:border-[#383531] hover:border-[#161514]"
          )}
        >
          <span className="size-1.5 rounded-full bg-[#CEF431] border border-[#161514]" />
          <span>Today {clampedToday}%</span>
        </button>

        <button
          type="button"
          onClick={() => toggleFocus("week")}
          aria-pressed={focusedRing === "week"}
          className={cn(
            "px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer",
            focusedRing === "week"
              ? "bg-[#03D26F] text-[#161514] border-[#161514] shadow-[1.5px_1.5px_0px_0px_#161514]"
              : "bg-white/80 dark:bg-[#1C1A18]/80 text-[#6B6B6B] dark:text-[#A8A29E] border-[#E8E5DF] dark:border-[#383531] hover:border-[#161514]"
          )}
        >
          <span className="size-1.5 rounded-full bg-[#03D26F] border border-[#161514]" />
          <span>Week {clampedWeek}%</span>
        </button>

        <button
          type="button"
          onClick={() => toggleFocus("streak")}
          aria-pressed={focusedRing === "streak"}
          className={cn(
            "px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer",
            focusedRing === "streak"
              ? "bg-[#F59E0B] text-[#161514] border-[#161514] shadow-[1.5px_1.5px_0px_0px_#161514]"
              : "bg-white/80 dark:bg-[#1C1A18]/80 text-[#6B6B6B] dark:text-[#A8A29E] border-[#E8E5DF] dark:border-[#383531] hover:border-[#161514]"
          )}
        >
          <span className="size-1.5 rounded-full bg-[#F59E0B] border border-[#161514]" />
          <span>Streak {clampedStreak}%</span>
        </button>
      </div>
    </div>
  );
}

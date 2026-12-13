"use client";

import React, { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import {
  useMascotStore,
  MASCOT_COLOR_THEMES,
  type MascotColorTheme,
  type MascotExpression,
} from "@/store/mascot-store";

export type StrobiState = "idle" | "focus" | "fire" | "celebrate" | "sleep";
export type StrobiGear = "gladiator" | "fitness" | "tasks" | "study" | "money" | "none";
type TransientReaction = "wink" | "salute" | "cheer" | null;

export interface StrobiCompanionProps {
  state?: StrobiState;
  gear?: StrobiGear;
  size?: number; // Default 48px
  className?: string;
  streakDays?: number;
  onClick?: () => void;
  title?: string;
  showAura?: boolean;
  colorTheme?: MascotColorTheme;
  expression?: MascotExpression;
  showGear?: boolean;
}

const STROBI_QUIPS = [
  "Discipline beats motivation every single day.",
  "Your streak is your foundation. Keep it going!",
  "One focus block at a time. Steady progress.",
  "A productive day begins with one checked habit.",
  "Start early and set the tone for the day.",
  "Consistency is your superpower. Keep moving forward.",
  "Small daily actions compound into lasting results.",
];

/**
 * Redesigned Lightweight Strobi Universal 3D Companion Avatar
 * - Zero SVG <filter> / <feGaussianBlur> / <gradient> defs per instance
 * - Zero idle setTimeout loops (uses GPU CSS @keyframes strobiBlink)
 * - Zero blur-sm aura spans (crisp Neobrutalist dashed halo)
 * - Interactive pointer-follow eye glance via DOM ref (zero React re-renders)
 */
export function StrobiCompanion({
  state = "idle",
  gear = "gladiator",
  size = 48,
  className = "",
  streakDays = 0,
  onClick,
  title,
  showAura = true,
  colorTheme: propColorTheme,
  expression: propExpression,
  showGear = true,
}: StrobiCompanionProps) {
  const storeColorTheme = useMascotStore((s) => s.colorTheme);
  const storeExpression = useMascotStore((s) => s.expression);
  const activeColorTheme = propColorTheme || storeColorTheme || "classic-blue";
  const configuredExpression = propExpression || storeExpression || "joy";
  const themeConfig = MASCOT_COLOR_THEMES[activeColorTheme] || MASCOT_COLOR_THEMES["classic-blue"];

  const [quipIndex, setQuipIndex] = useState(0);
  const [transientReaction, setTransientReaction] = useState<TransientReaction>(null);
  const [isBouncing, setIsBouncing] = useState(false);
  const faceRef = useRef<SVGGElement | null>(null);
  const reactionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
      if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = faceRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dx = Math.max(-2.6, Math.min(2.6, ((e.clientX - rect.left) / rect.width - 0.5) * 7));
    const dy = Math.max(-1.8, Math.min(1.8, ((e.clientY - rect.top) / rect.height - 0.5) * 5));
    el.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
  };

  const handleMouseLeave = () => {
    if (faceRef.current) {
      faceRef.current.style.transform = "translate(0px, 0px)";
    }
  };

  const handleStrobiClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    const soundVariant = quipIndex % 3 === 0 ? "salute" : quipIndex % 2 === 0 ? "happy" : "curious";
    soundFX.playBotChirp(soundVariant);
    soundFX.vibrate(25);

    setIsBouncing(true);
    if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current);
    bounceTimerRef.current = setTimeout(() => setIsBouncing(false), 260);

    if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    const reactions: TransientReaction[] = ["wink", "salute", "cheer"];
    setTransientReaction(reactions[quipIndex % reactions.length]);
    reactionTimerRef.current = setTimeout(() => {
      setTransientReaction(null);
    }, 1100);

    setQuipIndex((prev) => prev + 1);

    if (onClick) {
      onClick();
    } else {
      const quip = STROBI_QUIPS[quipIndex % STROBI_QUIPS.length];
      toast(quip, {
        icon: "✨",
        duration: 1600,
      });
    }
  };

  const effectiveExpression = transientReaction || state;
  const isCelebratory = effectiveExpression === "celebrate" || effectiveExpression === "cheer";
  const isFiery = effectiveExpression === "fire" || streakDays >= 3;
  const isSleeping = effectiveExpression === "sleep";
  const isFocused = effectiveExpression === "focus";
  const isWinking = effectiveExpression === "wink";

  const defaultTitle =
    gear === "fitness"
      ? "Strobi (Click for New Habit)"
      : gear === "tasks"
      ? "Strobi (Click for New Task)"
      : gear === "study"
      ? "Strobi (Click for Study Focus)"
      : gear === "money"
      ? "Strobi (Click to Log Expense)"
      : "Strobi (Click to Chat)";

  const [s0, s1, s2, s3, s4] = themeConfig.stops;
  const sphereBg = isCelebratory
    ? `radial-gradient(circle at 34% 28%, #BAF7D0 0%, #6EE7B7 22%, #10B981 55%, #047857 82%, #064E3B 100%)`
    : isFiery
    ? `radial-gradient(circle at 34% 28%, #FED7AA 0%, #FBBF24 22%, #F59E0B 55%, #D97706 82%, #92400E 100%)`
    : `radial-gradient(circle at 34% 28%, ${s0} 0%, ${s1} 20%, ${s2} 52%, ${s3} 80%, ${s4} 100%)`;

  return (
    <button
      type="button"
      onClick={handleStrobiClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      title={title || defaultTitle}
      aria-label={title || defaultTitle}
      className={cn(
        "relative inline-flex items-center justify-center p-0 bg-transparent border-0 outline-none focus:outline-none cursor-pointer shrink-0 select-none group transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] will-change-transform",
        isBouncing ? "scale-110 -translate-y-1" : "hover:scale-105 active:scale-95",
        className
      )}
      style={{
        width: size,
        height: size,
        background: "transparent",
        border: "none",
        boxShadow: "none",
      }}
    >
      {/* Crisp Non-Blur Neobrutalist Energy Halo (only when celebratory or fiery) */}
      {showAura && (isCelebratory || isFiery) && (
        <span
          className={cn(
            "absolute inset-[4%] rounded-full border-2 border-dashed pointer-events-none",
            isCelebratory ? "border-[#CEF431]" : "border-amber-400"
          )}
        />
      )}

      {/* Flat Layered Ground Contact Shadow (Zero SVG feGaussianBlur) */}
      <span
        className={cn(
          "absolute bottom-[7%] left-1/2 -translate-x-1/2 rounded-full bg-[#161514]/20 pointer-events-none transition-transform duration-200",
          isBouncing ? "w-[56%] h-[11%]" : "w-[48%] h-[11%]"
        )}
      />
      <span
        className={cn(
          "absolute bottom-[9%] left-1/2 -translate-x-1/2 rounded-full bg-[#161514]/30 pointer-events-none transition-transform duration-200",
          isBouncing ? "w-[32%] h-[6%]" : "w-[26%] h-[6%]"
        )}
      />

      {/* Hardware-Composited 3D Radial Sphere Body */}
      <span
        className="relative rounded-full border-[#161514] overflow-hidden pointer-events-none block"
        style={{
          width: "68%",
          height: "68%",
          borderWidth: Math.max(1.5, Math.round(size * 0.045)),
          background: sphereBg,
        }}
      >
        {/* Specular Gloss Highlight */}
        <span
          className="absolute top-[11%] left-[15%] w-[32%] h-[17%] rounded-full bg-white/65 -rotate-[30deg] pointer-events-none"
        />
        <span
          className="absolute top-[14%] left-[19%] w-[8%] h-[8%] rounded-full bg-white/95 pointer-events-none"
        />
        {/* Subtle Bottom Bounce Light */}
        <span
          className="absolute inset-x-[18%] bottom-[5%] h-[14%] rounded-full bg-white/20 pointer-events-none"
        />
      </span>

      {/* Lightweight Vector Overlay: Headgear & Facial Expressions (Zero defs/filters) */}
      <svg
        viewBox="0 0 100 100"
        width="100%"
        height="100%"
        className="absolute inset-0 size-full overflow-visible pointer-events-none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Modular Headgear */}
        {showGear && gear !== "none" && (
          <>
            {gear === "tasks" ? (
              <g>
                <line x1="50" y1="16" x2="50" y2="5" stroke="#161514" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="50" cy="5" r="4.2" fill="#F59E0B" stroke="#161514" strokeWidth="1.8" />
                <circle cx="51.5" cy="3.5" r="1.2" fill="#FFFFFF" />
                <rect x="44" y="14" width="12" height="3.5" rx="1.5" fill="#E2E8F0" stroke="#161514" strokeWidth="1.8" />
              </g>
            ) : gear === "study" ? (
              <g>
                <polygon
                  points="50,2 72,9.5 50,17 28,9.5"
                  fill="#1E1B4B"
                  stroke="#161514"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <rect x="40" y="15" width="20" height="4" rx="1.5" fill="#312E81" stroke="#161514" strokeWidth="2" />
                <circle cx="50" cy="9.5" r="1.8" fill="#F59E0B" stroke="#161514" strokeWidth="1" />
                <path d="M50 9.5 C 57 9.5, 62 13, 61 19" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" fill="none" />
              </g>
            ) : gear === "money" ? (
              <g>
                <path
                  d="M 26 27 C 36 18, 64 18, 74 27 L 70 30 C 62 23, 38 23, 30 30 Z"
                  fill="#059669"
                  stroke="#161514"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <circle cx="50" cy="16" r="3.6" fill="#F59E0B" stroke="#161514" strokeWidth="1.8" />
                <line x1="50" y1="14" x2="50" y2="18" stroke="#161514" strokeWidth="1.2" strokeLinecap="round" />
              </g>
            ) : gear === "fitness" ? (
              <g>
                <path
                  d="M 23 37 C 38 26, 62 26, 77 37 L 75 43 C 61 32, 39 32, 25 43 Z"
                  fill="#E11D48"
                  stroke="#161514"
                  strokeWidth="2.2"
                />
                <path d="M 28 39 C 39 30, 61 30, 72 39" stroke="#FFFFFF" strokeWidth="1.4" fill="none" />
                {isFiery && (
                  <path
                    d="M 50 3 C 45 11, 55 14, 50 22 C 58 15, 59 10, 50 3 Z"
                    fill="#F59E0B"
                    stroke="#161514"
                    strokeWidth="1.8"
                  />
                )}
              </g>
            ) : (
              <g>
                {isFiery ? (
                  <g>
                    <path
                      d="M42 22C36 11 46 2 50 1C54 6 64 11 58 22Z"
                      fill="#FF4343"
                      stroke="#161514"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M46 22C43 14 49 8 50 6C52 10 57 14 54 22Z"
                      fill="#FFB800"
                      stroke="#161514"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </g>
                ) : (
                  <g>
                    <circle cx="50" cy="15" r="3.8" fill="#CEF431" stroke="#161514" strokeWidth="2" />
                    <circle cx="51.2" cy="13.8" r="1.1" fill="#FFFFFF" />
                    <path d="M 44 16 L 50 11.5 L 56 16" stroke="#161514" strokeWidth="1.6" fill="none" strokeLinecap="round" />
                  </g>
                )}
              </g>
            )}
          </>
        )}

        {/* Facial Expressions (CSS blink + DOM-ref pointer glance) */}
        <g ref={faceRef} className="transition-transform duration-150 ease-out">
          {isSleeping ? (
            <g>
              <path d="M 39 49 Q 44 53 49 49" stroke="#111316" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M 53 49 Q 58 53 63 49" stroke="#111316" strokeWidth="3" strokeLinecap="round" fill="none" />
              <text x="68" y="34" fill="#818CF8" fontSize="11" fontWeight="900" fontFamily="monospace">Z</text>
              <text x="75" y="27" fill="#818CF8" fontSize="8" fontWeight="900" fontFamily="monospace">z</text>
            </g>
          ) : isCelebratory ? (
            <g>
              <path d="M 38 50 Q 43 43 48 50" stroke="#111316" strokeWidth="3.4" strokeLinecap="round" fill="none" />
              <path d="M 54 50 Q 59 43 64 50" stroke="#111316" strokeWidth="3.4" strokeLinecap="round" fill="none" />
              <ellipse cx="34" cy="54" rx="4.5" ry="2.6" fill="#CEF431" opacity="0.9" />
              <ellipse cx="68" cy="54" rx="4.5" ry="2.6" fill="#CEF431" opacity="0.9" />
              <path d="M 46 56 Q 51 60 56 56" stroke="#111316" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              <path d="M 72 32 L 73.5 36 L 77.5 37.5 L 73.5 39 L 72 43 L 70.5 39 L 66.5 37.5 L 70.5 36 Z" fill="#CEF431" />
            </g>
          ) : isWinking || configuredExpression === "wink" ? (
            <g>
              <path d="M 38 46 L 43 49.5 L 38 53" stroke="#111316" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <ellipse cx="58" cy="48.5" rx="4.2" ry="4.5" fill="#111316" />
              <circle cx="56.6" cy="46.8" r="1.5" fill="#FFFFFF" />
              <path d="M 46 57 Q 50 60 54 57" stroke="#111316" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            </g>
          ) : configuredExpression === "shades" ? (
            <g>
              <rect x="33" y="42" width="15" height="12" rx="3" fill="#111316" stroke="#161514" strokeWidth="1.2" />
              <rect x="52" y="42" width="15" height="12" rx="3" fill="#111316" stroke="#161514" strokeWidth="1.2" />
              <line x1="48" y1="46" x2="52" y2="46" stroke="#111316" strokeWidth="2.5" />
              <line x1="36" y1="44" x2="43" y2="52" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" strokeLinecap="round" />
              <line x1="55" y1="44" x2="62" y2="52" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" strokeLinecap="round" />
              <path d="M 46 58 Q 50 61 54 58" stroke="#111316" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            </g>
          ) : configuredExpression === "zen" ? (
            <g>
              <path d="M 39 49 Q 44 54 49 49" stroke="#111316" strokeWidth="3.2" strokeLinecap="round" fill="none" />
              <path d="M 51 49 Q 56 54 61 49" stroke="#111316" strokeWidth="3.2" strokeLinecap="round" fill="none" />
              <path d="M 47 57 Q 50 59.5 53 57" stroke="#111316" strokeWidth="2" strokeLinecap="round" fill="none" />
            </g>
          ) : configuredExpression === "fire" ? (
            <g>
              <path d="M 38 43 L 49 46" stroke="#111316" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M 62 43 L 51 46" stroke="#111316" strokeWidth="2.8" strokeLinecap="round" />
              <ellipse cx="43" cy="49" rx="4" ry="4.5" fill="#111316" />
              <circle cx="42" cy="47.5" r="1.4" fill="#FFFFFF" />
              <ellipse cx="57" cy="49" rx="4" ry="4.5" fill="#111316" />
              <circle cx="56" cy="47.5" r="1.4" fill="#FFFFFF" />
              <path d="M 46 57 Q 50 60 54 57" stroke="#111316" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            </g>
          ) : configuredExpression === "scholar" || isFocused ? (
            <g>
              <circle cx="43" cy="48" r="6" stroke="#111316" strokeWidth="2" fill="rgba(255,255,255,0.25)" />
              <circle cx="57" cy="48" r="6" stroke="#111316" strokeWidth="2" fill="rgba(255,255,255,0.25)" />
              <line x1="49" y1="48" x2="51" y2="48" stroke="#111316" strokeWidth="2.2" />
              <circle cx="43" cy="48" r="3" fill="#111316" />
              <circle cx="42" cy="46.8" r="1.1" fill="#FFFFFF" />
              <circle cx="57" cy="48" r="3" fill="#111316" />
              <circle cx="56" cy="46.8" r="1.1" fill="#FFFFFF" />
              <path d="M 47 57 Q 50 59.5 53 57" stroke="#111316" strokeWidth="2" strokeLinecap="round" fill="none" />
            </g>
          ) : (
            <g>
              <g className="animate-strobi-blink">
                <ellipse cx="43" cy="48" rx="4.2" ry="4.6" fill="#111316" />
                <circle cx="41.6" cy="46.2" r="1.5" fill="#FFFFFF" />
                <circle cx="44.2" cy="49.5" r="0.9" fill="#9DB9FF" opacity="0.6" />
                <ellipse cx="59" cy="48" rx="4.2" ry="4.6" fill="#111316" />
                <circle cx="57.6" cy="46.2" r="1.5" fill="#FFFFFF" />
                <circle cx="60.2" cy="49.5" r="0.9" fill="#9DB9FF" opacity="0.6" />
              </g>
              <path
                d="M 46 56.5 Q 50 60 54 56.5"
                stroke="#111316"
                strokeWidth="2.2"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          )}
        </g>
      </svg>
    </button>
  );
}

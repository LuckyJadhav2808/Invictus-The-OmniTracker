"use client";

import React, { useState, useEffect, useRef } from "react";
import { strobiToast } from "@/lib/utils/toasts";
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
  variant?: "sticker" | "minimal";
  interactive?: boolean;
}

const STROBI_QUIPS = [
  "One small step right now beats a perfect plan later.",
  "Your streak is growing. Keep it gentle and steady.",
  "Pick one thing to finish first — I'll cheer you on.",
  "Checking off one habit changes the tone of the day.",
  "Consistency is quiet magic. Nice work showing up.",
  "Take a breath, sip some water, keep moving.",
  "Progress over perfection, every single day.",
];

/**
 * Lightweight Tactile Die-Cut Sticker Strobi
 * - Single flat SVG (zero <filter>, <feGaussianBlur>, or layered gradient divs)
 * - GPU-only CSS micro-animations (blink, gentle float, antenna sway, click pop)
 * - Pointer-follow face parallax via DOM ref (zero React re-renders)
 * - Respects prefers-reduced-motion automatically via globals.css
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
  variant = "sticker",
  interactive = true,
}: StrobiCompanionProps) {
  const storeColorTheme = useMascotStore((s) => s.colorTheme);
  const storeExpression = useMascotStore((s) => s.expression);
  const activeColorTheme = propColorTheme || storeColorTheme || "classic-blue";
  const configuredExpression = propExpression || storeExpression || "joy";
  const themeConfig =
    MASCOT_COLOR_THEMES[activeColorTheme] || MASCOT_COLOR_THEMES["classic-blue"];

  const [quipIndex, setQuipIndex] = useState(0);
  const [transientReaction, setTransientReaction] = useState<TransientReaction>(null);
  const [isPopping, setIsPopping] = useState(false);
  const faceRef = useRef<SVGGElement | null>(null);
  const reactionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
      if (popTimerRef.current) clearTimeout(popTimerRef.current);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!interactive) return;
    const el = faceRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dx = Math.max(-2.8, Math.min(2.8, ((e.clientX - rect.left) / rect.width - 0.5) * 7.5));
    const dy = Math.max(-2, Math.min(2, ((e.clientY - rect.top) / rect.height - 0.5) * 5.5));
    el.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
  };

  const handleMouseLeave = () => {
    if (faceRef.current) {
      faceRef.current.style.transform = "translate(0px, 0px)";
    }
  };

  const handleStrobiClick = (e: React.MouseEvent) => {
    if (!interactive) return;
    e.stopPropagation();

    const soundVariant =
      quipIndex % 3 === 0 ? "salute" : quipIndex % 2 === 0 ? "happy" : "curious";
    soundFX.playBotChirp(soundVariant);
    soundFX.vibrate(20);

    setIsPopping(true);
    if (popTimerRef.current) clearTimeout(popTimerRef.current);
    popTimerRef.current = setTimeout(() => setIsPopping(false), 320);

    if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    const reactions: TransientReaction[] = ["wink", "cheer", "salute"];
    setTransientReaction(reactions[quipIndex % reactions.length]);
    reactionTimerRef.current = setTimeout(() => {
      setTransientReaction(null);
    }, 1000);

    setQuipIndex((prev) => prev + 1);

    if (onClick) {
      onClick();
    } else {
      const quip = STROBI_QUIPS[quipIndex % STROBI_QUIPS.length];
      strobiToast.today(quip, {
        duration: 2400,
        skipDedupe: true,
        gear,
        quip: "Tap anytime for a nudge.",
      });
    }
  };

  const effectiveExpression = transientReaction || state;
  const isCelebratory = effectiveExpression === "celebrate" || effectiveExpression === "cheer";
  const isFiery = effectiveExpression === "fire" || streakDays >= 3;
  const isSleeping = effectiveExpression === "sleep";
  const isFocused = effectiveExpression === "focus";
  const isWinking = effectiveExpression === "wink";
  const isSaluting = effectiveExpression === "salute";
  const isMinimal = variant === "minimal";

  // Warm matte pastel body color
  const bodyColor = isCelebratory
    ? "#8FD1A2"
    : isSleeping
    ? "#C5B4E3"
    : isFiery
    ? "#F3D87B"
    : themeConfig.previewColor || "#67C7E4";

  const cheekColor = isCelebratory ? "#EFA8C4" : isFiery ? "#F2A79A" : "#F2A79A";

  const defaultTitle =
    gear === "fitness"
      ? "Strobi — Tap for a habit boost"
      : gear === "tasks"
      ? "Strobi — Tap for a quick nudge"
      : gear === "study"
      ? "Strobi — Tap for focus mode"
      : gear === "money"
      ? "Strobi — Tap for a money tip"
      : "Strobi — Tap to say hi";

  const shouldShowStickerBorder = !isMinimal;
  const shouldFloat = !isMinimal && !isSleeping && !isPopping && size >= 36;

  const WrapperTag = interactive ? "button" : "span";

  return (
    <WrapperTag
      {...(interactive
        ? {
            type: "button" as const,
            onClick: handleStrobiClick,
            onMouseMove: handleMouseMove,
            onMouseLeave: handleMouseLeave,
            title: title || defaultTitle,
            "aria-label": title || defaultTitle,
          }
        : {
            "aria-hidden": true as const,
          })}
      className={cn(
        "relative inline-flex items-center justify-center p-0 bg-transparent border-0 outline-none shrink-0 select-none transition-transform duration-150 ease-out",
        interactive ? "cursor-pointer hover:scale-[1.06] active:scale-[0.94]" : "pointer-events-none",
        isPopping && "animate-strobi-pop",
        shouldShowStickerBorder && "drop-shadow-[0_4px_10px_rgba(27,25,23,0.1)]",
        className
      )}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 80 80"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(
          "w-full h-full overflow-visible pointer-events-none",
          !isPopping && shouldFloat && "animate-strobi-float"
        )}
        aria-hidden="true"
      >
        {/* Subtle celebrate sparkles (flat pastel stars, zero blur) */}
        {showAura && isCelebratory && !isMinimal && (
          <g>
            <path
              d="M66 16L67.6 20.4L72 22L67.6 23.6L66 28L64.4 23.6L60 22L64.4 20.4Z"
              fill="#E6BA62"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M12 24L13.2 27.2L16.4 28.4L13.2 29.6L12 32.8L10.8 29.6L7.6 28.4L10.8 27.2Z"
              fill="#F3D87B"
              stroke="#FFFFFF"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Modular Die-Cut Sticker Headgear (Behind head contour) */}
        {showGear && gear !== "none" && (
          <g className={cn(!isMinimal && !isSleeping && gear !== "fitness" && "animate-strobi-antenna")}>
            {isFiery ? (
              <g>
                {shouldShowStickerBorder && (
                  <path
                    d="M32 23C29 13 37 5 40 3C44 8 51 13 48 23Z"
                    fill="#FFFFFF"
                    stroke="#FFFFFF"
                    strokeWidth="6"
                    strokeLinejoin="round"
                  />
                )}
                <path
                  d="M32 23C29 13 37 5 40 3C44 8 51 13 48 23Z"
                  fill="#F2A79A"
                />
                <path
                  d="M36 22C34 15 38.5 10.5 40 8.5C42 11.5 46 15 44 22Z"
                  fill="#E6BA62"
                />
              </g>
            ) : gear === "study" ? (
              <g>
                {shouldShowStickerBorder && (
                  <polygon
                    points="40,5 61,13 40,21 19,13"
                    fill="#FFFFFF"
                    stroke="#FFFFFF"
                    strokeWidth="6"
                    strokeLinejoin="round"
                  />
                )}
                <polygon points="40,5 61,13 40,21 19,13" fill="#1B1917" />
                <circle cx="40" cy="13" r="2.2" fill="#E6BA62" />
                <path
                  d="M40 13C49 13 55 17 55 24"
                  stroke="#E6BA62"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="55" cy="25" r="2.2" fill="#E6BA62" />
              </g>
            ) : gear === "money" ? (
              <g>
                {shouldShowStickerBorder && (
                  <circle cx="40" cy="13" r="9.5" fill="#FFFFFF" />
                )}
                <circle cx="40" cy="13" r="7" fill="#E6BA62" />
                <text
                  x="40"
                  y="16.5"
                  textAnchor="middle"
                  fontFamily="Anton, sans-serif"
                  fontSize="9.5"
                  fill="#1B1917"
                >
                  ₹
                </text>
              </g>
            ) : gear === "tasks" ? (
              <g>
                {shouldShowStickerBorder && (
                  <>
                    <path d="M40 21V11" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
                    <circle cx="40" cy="10" r="6.5" fill="#FFFFFF" />
                  </>
                )}
                <path d="M40 21V11" stroke="#1B1917" strokeWidth="3" strokeLinecap="round" />
                <circle cx="40" cy="10" r="4.5" fill="#F2A79A" />
              </g>
            ) : gear === "fitness" ? null : (
              /* Signature Strobi Antenna with Gold Orb */
              <g>
                {shouldShowStickerBorder && (
                  <>
                    <path d="M40 21V10" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
                    <circle cx="40" cy="9.5" r="6.2" fill="#FFFFFF" />
                  </>
                )}
                <path d="M40 21V10" stroke="#1B1917" strokeWidth="3" strokeLinecap="round" />
                <circle cx="40" cy="9.5" r="4.2" fill="#E6BA62" />
              </g>
            )}
          </g>
        )}

        {/* White Die-Cut Sticker Cutout Backing */}
        {shouldShowStickerBorder && <circle cx="40" cy="43" r="29" fill="#FFFFFF" />}

        {/* Main Sunlit Matte Pastel Body */}
        <circle cx="40" cy="43" r="24" fill={bodyColor} />

        {/* Subtle Paper-Cut Top Highlight Arc (no glossy 3D orb look) */}
        <path
          d="M25 31C28.5 25.5 34 22.8 40 22.8"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.45"
        />

        {/* Fitness Headband Sticker (drawn over top of head) */}
        {showGear && gear === "fitness" && (
          <g>
            <path
              d="M17.5 35.5C24.5 28 55.5 28 62.5 35.5L60.5 41.5C54 35 26 35 19.5 41.5Z"
              fill="#F2A79A"
            />
            <path
              d="M21 37.5C28 31.8 52 31.8 59 37.5"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.85"
            />
          </g>
        )}

        {/* Expressive Face Group (Direct DOM-ref pointer parallax) */}
        <g ref={faceRef} className="transition-transform duration-150 ease-out">
          {isSleeping ? (
            <g>
              <path
                d="M29 44Q33 48 37 44"
                stroke="#1B1917"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M43 44Q47 48 51 44"
                stroke="#1B1917"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="25" cy="49" r="3" fill={cheekColor} opacity="0.65" />
              <circle cx="55" cy="49" r="3" fill={cheekColor} opacity="0.65" />
              <path
                d="M36 53Q40 55.5 44 53"
                stroke="#1B1917"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <g className="animate-strobi-sleep">
                <text
                  x="57"
                  y="25"
                  fill="#1B1917"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-sans), sans-serif"
                >
                  z
                </text>
                <text
                  x="64"
                  y="17"
                  fill="#1B1917"
                  fontSize="8.5"
                  fontWeight="700"
                  fontFamily="var(--font-sans), sans-serif"
                >
                  z
                </text>
              </g>
            </g>
          ) : isCelebratory || isSaluting ? (
            <g>
              <path
                d="M28 45Q32.5 39.5 37 45"
                stroke="#1B1917"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M43 45Q47.5 39.5 52 45"
                stroke="#1B1917"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <ellipse cx="24.5" cy="49" rx="3.8" ry="2.4" fill={cheekColor} opacity="0.85" />
              <ellipse cx="55.5" cy="49" rx="3.8" ry="2.4" fill={cheekColor} opacity="0.85" />
              <path
                d="M33 52.5Q40 58.5 47 52.5"
                stroke="#1B1917"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </g>
          ) : isWinking || configuredExpression === "wink" ? (
            <g>
              <path
                d="M29 41.5L34 44.5L29 47.5"
                stroke="#1B1917"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="48" cy="44" r="3.4" fill="#1B1917" />
              <ellipse cx="25" cy="49.5" rx="3.3" ry="2.2" fill={cheekColor} opacity="0.85" />
              <ellipse cx="55" cy="49.5" rx="3.3" ry="2.2" fill={cheekColor} opacity="0.85" />
              <path
                d="M34 52Q40 56.5 46 52"
                stroke="#1B1917"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </g>
          ) : configuredExpression === "shades" ? (
            <g>
              <rect x="24" y="38.5" width="14" height="10" rx="3.5" fill="#1B1917" />
              <rect x="42" y="38.5" width="14" height="10" rx="3.5" fill="#1B1917" />
              <line x1="38" y1="42.5" x2="42" y2="42.5" stroke="#1B1917" strokeWidth="2.5" />
              <path d="M27.5 41L33 46" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
              <path d="M45.5 41L51 46" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
              <path
                d="M35 53.5Q40 56.5 45 53.5"
                stroke="#1B1917"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>
          ) : configuredExpression === "zen" ? (
            <g>
              <path
                d="M28.5 44.5Q33 48.5 37.5 44.5"
                stroke="#1B1917"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M42.5 44.5Q47 48.5 51.5 44.5"
                stroke="#1B1917"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <ellipse cx="25" cy="49.5" rx="3.2" ry="2.1" fill={cheekColor} opacity="0.75" />
              <ellipse cx="55" cy="49.5" rx="3.2" ry="2.1" fill={cheekColor} opacity="0.75" />
              <path
                d="M36 53Q40 55.5 44 53"
                stroke="#1B1917"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
          ) : configuredExpression === "scholar" || isFocused ? (
            <g>
              <circle cx="32" cy="43.5" r="6" stroke="#1B1917" strokeWidth="2.3" fill="rgba(255,255,255,0.28)" />
              <circle cx="48" cy="43.5" r="6" stroke="#1B1917" strokeWidth="2.3" fill="rgba(255,255,255,0.28)" />
              <line x1="38" y1="43.5" x2="42" y2="43.5" stroke="#1B1917" strokeWidth="2.3" />
              <circle cx="32" cy="43.5" r="2.6" fill="#1B1917" />
              <circle cx="48" cy="43.5" r="2.6" fill="#1B1917" />
              <path
                d="M36 54Q40 56.5 44 54"
                stroke="#1B1917"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          ) : configuredExpression === "fire" || isFiery ? (
            <g>
              <g className="animate-strobi-blink">
                <circle cx="32" cy="44" r="3.4" fill="#1B1917" />
                <circle cx="48" cy="44" r="3.4" fill="#1B1917" />
              </g>
              <path d="M27.5 38.5L36.5 40.5" stroke="#1B1917" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M52.5 38.5L43.5 40.5" stroke="#1B1917" strokeWidth="2.6" strokeLinecap="round" />
              <ellipse cx="25" cy="49.5" rx="3.4" ry="2.2" fill={cheekColor} opacity="0.8" />
              <ellipse cx="55" cy="49.5" rx="3.4" ry="2.2" fill={cheekColor} opacity="0.8" />
              <path
                d="M33.5 52.5Q40 57 46.5 52.5"
                stroke="#1B1917"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </g>
          ) : (
            /* Default Warm Joy Expression */
            <g>
              <g className="animate-strobi-blink">
                <circle cx="32" cy="44" r="3.4" fill="#1B1917" />
                <circle cx="48" cy="44" r="3.4" fill="#1B1917" />
              </g>
              <ellipse cx="25.5" cy="49.2" rx="3.4" ry="2.2" fill={cheekColor} opacity="0.85" />
              <ellipse cx="54.5" cy="49.2" rx="3.4" ry="2.2" fill={cheekColor} opacity="0.85" />
              <path
                d="M33.5 52Q40 56.8 46.5 52"
                stroke="#1B1917"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>
      </svg>
    </WrapperTag>
  );
}

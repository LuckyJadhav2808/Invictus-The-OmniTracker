"use client";

/**
 * Redesigned GPU-Composited Liquid Slider
 * Preserves 100% of LiquidSliderProps, pointer/keyboard/ARIA/haptic behavior,
 * while replacing the 120Hz 34-column SVG path-rebuilding loop with pure
 * GPU-composited `transform: translate3d()` + `rotate()` layers.
 */

import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const WIDTH = 280;
const HEIGHT = 360;
const GLASS_HEIGHT = 208;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function haptic() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(4);
  }
}

export interface LiquidSliderProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Shown after the number. */
  unit?: string;
  label?: string;
  /** Formats the readout and `aria-valuetext`. */
  formatValue?: (value: number) => string;
  className?: string;
}

const defaultFormat = (value: number) => value.toLocaleString("en-US");

export default function LiquidSlider({
  value: valueProp,
  defaultValue = 1250,
  onValueChange,
  min = 0,
  max = 2000,
  step = 50,
  unit = "ml",
  label = "Water today",
  formatValue = defaultFormat,
  className,
}: LiquidSliderProps) {
  const [internal, setInternal] = useState(defaultValue);
  const value = clamp(valueProp ?? internal, min, max);
  const [dragging, setDragging] = useState(false);
  const [isActiveMotion, setIsActiveMotion] = useState(false);
  const labelId = useId();

  const glassRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const meniscusRef = useRef<HTMLDivElement>(null);
  const heldRef = useRef(false);
  const pointerIdRef = useRef(-1);
  const lastYRef = useRef(0);
  const tiltTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fraction = clamp(max - min > 0 ? (value - min) / (max - min) : 0, 0, 1);

  // Handlers outlive the render they came from; read latest props here.
  const latest = useRef({ value, min, max, step, onValueChange });
  latest.current = { value, min, max, step, onValueChange };

  const triggerSlosh = useCallback((tiltDeg: number) => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    if (meniscusRef.current) {
      meniscusRef.current.style.transform = `rotate(${clamp(tiltDeg, -5, 5).toFixed(2)}deg)`;
    }
    if (tiltTimerRef.current) clearTimeout(tiltTimerRef.current);
    tiltTimerRef.current = setTimeout(() => {
      if (meniscusRef.current) {
        meniscusRef.current.style.transform = "rotate(0deg)";
      }
    }, 140);

    setIsActiveMotion(true);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => {
      setIsActiveMotion(false);
    }, 1200);
  }, []);

  useEffect(() => {
    return () => {
      if (tiltTimerRef.current) clearTimeout(tiltTimerRef.current);
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  const commit = useCallback(
    (next: number) => {
      const { min: lo, max: hi, step: inc } = latest.current;
      const snapped = clamp(
        Number((Math.round((next - lo) / inc) * inc + lo).toFixed(10)),
        lo,
        hi
      );
      if (snapped === latest.current.value) {
        return;
      }
      // A light tick each time the level crosses a quarter.
      const quarter = (hi - lo) / 4;
      if (
        quarter > 0 &&
        Math.floor((snapped - lo) / quarter) !==
          Math.floor((latest.current.value - lo) / quarter)
      ) {
        haptic();
      }
      latest.current.value = snapped;
      if (valueProp === undefined) {
        setInternal(snapped);
      }
      latest.current.onValueChange?.(snapped);
    },
    [valueProp]
  );

  const updateFromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = glassRef.current?.getBoundingClientRect();
    if (!rect || rect.height <= 0) return;

    const raw = clamp((rect.bottom - event.clientY) / rect.height, 0, 1);
    const dy = event.clientY - lastYRef.current;
    lastYRef.current = event.clientY;

    // Immediate GPU transform update on the fill layer before React commit
    if (fillRef.current) {
      fillRef.current.style.transition = "none";
      fillRef.current.style.transform = `translate3d(0, ${((1 - raw) * 100).toFixed(2)}%, 0)`;
    }

    triggerSlosh(dy * 0.35);

    const { min: lo, max: hi } = latest.current;
    commit(lo + raw * (hi - lo));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    if (heldRef.current) {
      return;
    }
    event.preventDefault();
    (event.currentTarget.closest('[role="slider"]') as HTMLElement | null)?.focus({
      preventScroll: true,
    });
    event.currentTarget.setPointerCapture(event.pointerId);
    heldRef.current = true;
    pointerIdRef.current = event.pointerId;
    lastYRef.current = event.clientY;
    setDragging(true);
    updateFromPointer(event);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (heldRef.current && pointerIdRef.current === event.pointerId) {
      updateFromPointer(event);
    }
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!heldRef.current || pointerIdRef.current !== event.pointerId) {
      return;
    }
    heldRef.current = false;
    pointerIdRef.current = -1;
    setDragging(false);
    if (fillRef.current) {
      fillRef.current.style.transition =
        "transform 220ms cubic-bezier(0.16, 1, 0.3, 1)";
      fillRef.current.style.transform = `translate3d(0, ${((1 - fraction) * 100).toFixed(2)}%, 0)`;
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { min: lo, max: hi, step: inc } = latest.current;
    const big = Math.max(inc, (hi - lo) / 10);
    const moves: Record<string, number> = {
      ArrowUp: value + inc,
      ArrowRight: value + inc,
      ArrowDown: value - inc,
      ArrowLeft: value - inc,
      PageUp: value + big,
      PageDown: value - big,
      Home: lo,
      End: hi,
    };
    const next = Object.hasOwn(moves, event.key) ? moves[event.key] : null;
    if (next === null) {
      return;
    }
    event.preventDefault();
    commit(next);
    triggerSlosh(next > value ? -3 : 3);
  };

  const ticks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div
      aria-labelledby={labelId}
      aria-orientation="vertical"
      aria-valuemax={max}
      aria-valuemin={min}
      aria-valuenow={value}
      aria-valuetext={`${formatValue(value)} ${unit}`.trim()}
      className={cn(
        "relative select-none overflow-hidden rounded-3xl border-2 border-[#161514] dark:border-[#38332E] bg-surface dark:bg-[#1C1A18] text-ink dark:text-[#FAF8F5] shadow-[3px_3px_0px_0px_#161514] dark:shadow-[3px_3px_0px_0px_#000000] outline-none focus-visible:outline-2 focus-visible:outline-[#161514] focus-visible:outline-offset-2",
        className
      )}
      onKeyDown={handleKeyDown}
      role="slider"
      style={{ width: WIDTH, height: HEIGHT }}
      tabIndex={0}
    >
      {/* Top Readout */}
      <div className="pointer-events-none absolute inset-x-0 top-0 p-6 z-10">
        <p className="text-sm text-zinc-500 dark:text-zinc-400" id={labelId}>
          {label}
        </p>
        <p className="mt-0.5 font-medium text-2xl tabular-nums tracking-tight">
          {formatValue(value)}
          <span className="ml-1 text-base text-zinc-400">{unit}</span>
        </p>
      </div>

      {/* Interactive Cylinder Stage */}
      <div
        className={cn(
          "absolute inset-0 flex items-end justify-center pb-10 pt-24 touch-none",
          dragging ? "cursor-grabbing" : "cursor-grab"
        )}
        onLostPointerCapture={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div className="relative flex items-center pl-8">
          {/* Glass Cylinder Shell */}
          <div
            ref={glassRef}
            className="relative w-[112px] rounded-b-[28px] rounded-t-[14px] border-2 border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/60 overflow-hidden"
            style={{ height: GLASS_HEIGHT }}
          >
            {/* Top Rim Ellipse */}
            <div className="pointer-events-none absolute -top-[2px] inset-x-0 h-4 rounded-[50%] border border-zinc-300 dark:border-zinc-700 z-20" />

            {/* GPU-Composited Liquid Fill */}
            <div
              ref={fillRef}
              className="absolute inset-0 bg-gradient-to-b from-sky-400 via-sky-500 to-sky-600 will-change-transform motion-reduce:transition-none"
              style={{
                transform: `translate3d(0, ${((1 - fraction) * 100).toFixed(2)}%, 0)`,
                transition: dragging
                  ? "none"
                  : "transform 220ms cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            >
              {/* Elliptical Meniscus Surface */}
              <div
                ref={meniscusRef}
                className="absolute -top-2 -inset-x-2 h-4 rounded-[50%] bg-sky-300 dark:bg-sky-300 border-t border-white/60 will-change-transform motion-reduce:transition-none"
                style={{
                  transition: "transform 240ms cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              />

              {/* Lightweight GPU Bubbles (active only during motion, hidden when empty) */}
              {fraction > 0.04 && (
                <>
                  <span
                    className={cn(
                      "pointer-events-none absolute bottom-3 left-4 size-1.5 rounded-full bg-surface/55 transition-opacity duration-300 motion-reduce:hidden",
                      isActiveMotion || dragging ? "opacity-80 animate-bounce" : "opacity-0"
                    )}
                  />
                  <span
                    className={cn(
                      "pointer-events-none absolute bottom-6 left-12 size-2 rounded-full bg-surface/45 transition-opacity duration-300 motion-reduce:hidden",
                      isActiveMotion || dragging ? "opacity-75 animate-pulse" : "opacity-0"
                    )}
                  />
                  <span
                    className={cn(
                      "pointer-events-none absolute bottom-2 right-5 size-1 rounded-full bg-surface/65 transition-opacity duration-300 motion-reduce:hidden",
                      isActiveMotion || dragging ? "opacity-85 animate-bounce" : "opacity-0"
                    )}
                  />
                </>
              )}
            </div>

            {/* Left Wall Specular Reflection */}
            <div className="pointer-events-none absolute top-5 bottom-4 left-2 w-[3px] rounded-full bg-white/50 dark:bg-white/15 z-20" />
          </div>

          {/* Graduation Ticks */}
          <div
            className="ml-2.5 flex flex-col justify-between text-[10px] font-mono tabular-nums text-zinc-400 dark:text-zinc-500 select-none py-0.5"
            style={{ height: GLASS_HEIGHT }}
          >
            {ticks.map((t) => {
              const tickValue = min + t * (max - min);
              return (
                <div key={t} className="flex items-center gap-1.5">
                  <span className="w-2 h-px bg-zinc-900/25 dark:bg-white/30" />
                  <span>{formatValue(tickValue)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

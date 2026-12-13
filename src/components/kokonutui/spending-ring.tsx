"use client";

/**
 * Redesigned GPU-Composited Spending Ring
 * Eliminates the 240Hz sub-stepped requestAnimationFrame spring loop while
 * preserving 100% of pointer drag, flick-velocity projection, tap-to-slice,
 * keyboard navigation, ARIA attributes, and Invictus Neobrutalist styling.
 */

import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const SIZE = 240;
const C = SIZE / 2;
const R = 90;
const STROKE = 24;
// Degrees left empty between categories.
const GAP = 2.4;
// How far ahead a flick is projected when choosing where it lands, in seconds.
const PROJECT = 0.2;
// Movement under this many pixels is a tap, not a spin.
const TAP_SLOP = 5;

export interface SpendingCategory {
  name: string;
  amount: number;
  /** Change from last month, in percent. */
  change?: number;
  /** Tailwind classes for the segment stroke and the legend dot. */
  stroke: string;
  dot: string;
}

export interface SpendingRingProps {
  title?: string;
  categories?: SpendingCategory[];
  currency?: string;
  currencySymbol?: string;
  className?: string;
}

const DEFAULT_CATEGORIES: SpendingCategory[] = [
  {
    name: "Housing",
    amount: 1250,
    change: 0,
    stroke: "stroke-sky-500 dark:stroke-sky-400",
    dot: "bg-sky-500 dark:bg-sky-400",
  },
  {
    name: "Groceries",
    amount: 486.2,
    change: -6.1,
    stroke: "stroke-emerald-500 dark:stroke-emerald-400",
    dot: "bg-emerald-500 dark:bg-emerald-400",
  },
  {
    name: "Shopping",
    amount: 398.1,
    change: 22.4,
    stroke: "stroke-rose-500 dark:stroke-rose-400",
    dot: "bg-rose-500 dark:bg-rose-400",
  },
  {
    name: "Dining out",
    amount: 312.75,
    change: 12.8,
    stroke: "stroke-amber-400 dark:stroke-amber-300",
    dot: "bg-amber-400 dark:bg-amber-300",
  },
  {
    name: "Transport",
    amount: 214.4,
    change: -3.5,
    stroke: "stroke-violet-500 dark:stroke-violet-400",
    dot: "bg-violet-500 dark:bg-violet-400",
  },
  {
    name: "Subscriptions",
    amount: 86.97,
    change: 0,
    stroke: "stroke-zinc-400 dark:stroke-zinc-500",
    dot: "bg-zinc-400 dark:bg-zinc-500",
  },
];

/** Wraps an angle into -180..180. */
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

/** A point on the ring, with 0° at the top and angles running clockwise. */
function polar(deg: number, r = R) {
  const rad = (deg * Math.PI) / 180;
  return [C + r * Math.sin(rad), C - r * Math.cos(rad)] as const;
}

function arc(from: number, to: number) {
  const [x0, y0] = polar(from);
  const [x1, y1] = polar(to);
  const large = to - from > 180 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/** The category whose slice covers an angle on the ring. */
function sliceAt(spans: { from: number; to: number }[], deg: number) {
  const a = ((deg % 360) + 360) % 360;
  const index = spans.findIndex((s) => a >= s.from && a < s.to);
  return index === -1 ? 0 : index;
}

export default function SpendingRing({
  title = "Category Breakdown",
  categories = DEFAULT_CATEGORIES,
  currency = "INR",
  currencySymbol,
  className,
}: SpendingRingProps) {
  const [selected, setSelected] = useState(0);
  const [dragging, setDragging] = useState(false);
  const ringLayerRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef(0);

  const total = categories.reduce((sum, c) => sum + c.amount, 0);
  const spans = useMemo(() => {
    let at = 0;
    return categories.map((c) => {
      const sweep = total ? (c.amount / total) * 360 : 360 / categories.length;
      const span = { from: at, to: at + sweep, mid: at + sweep / 2 };
      at += sweep;
      return span;
    });
  }, [categories, total]);

  const initialAngle = -(spans[0]?.mid ?? 0);
  const angleRef = useRef(initialAngle);
  const targetRef = useRef(initialAngle);
  const velocityRef = useRef(0);
  const dragRef = useRef<null | {
    id: number;
    angle: number;
    time: number;
    moved: number;
    x: number;
    y: number;
  }>(null);

  const money = useMemo(
    () => ({
      format: (n: number) =>
        currencySymbol
          ? `${currencySymbol}${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
          : new Intl.NumberFormat("en-US", {
              style: "currency",
              currency,
              maximumFractionDigits: 2,
              minimumFractionDigits: 2,
            }).format(n),
    }),
    [currency, currencySymbol]
  );

  // The legend rounds to whole units.
  const wholeMoney = useMemo(
    () => ({
      format: (n: number) =>
        currencySymbol
          ? `${currencySymbol}${Math.round(n).toLocaleString("en-IN")}`
          : new Intl.NumberFormat("en-US", {
              style: "currency",
              currency,
              maximumFractionDigits: 0,
              minimumFractionDigits: 0,
            }).format(n),
    }),
    [currency, currencySymbol]
  );

  const applyRotation = useCallback((deg: number, instant: boolean) => {
    const el = ringLayerRef.current;
    if (!el) return;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.style.transition =
      instant || reduceMotion
        ? "none"
        : "transform 380ms cubic-bezier(0.22, 1, 0.36, 1)";
    el.style.transform = `rotate(${deg.toFixed(2)}deg)`;
  }, []);

  /** Turn the ring to a slice via GPU CSS transform. */
  const turnTo = useCallback(
    (index: number, rest = angleRef.current) => {
      const clampedIdx = Math.max(0, Math.min(index, spans.length - 1));
      const goal = -(spans[clampedIdx]?.mid ?? 0);
      const nextAngle = rest + wrap(goal - rest);
      angleRef.current = nextAngle;
      targetRef.current = nextAngle;
      selectedRef.current = clampedIdx;
      setSelected(clampedIdx);
      applyRotation(nextAngle, false);
    },
    [applyRotation, spans]
  );

  // Keep the same slice under the marker when category data updates.
  useEffect(() => {
    const index = Math.max(0, Math.min(selectedRef.current, spans.length - 1));
    const goal = -(spans[index]?.mid ?? 0);
    if (Math.abs(wrap(goal - targetRef.current)) < 0.001) {
      return;
    }
    angleRef.current = goal;
    targetRef.current = goal;
    velocityRef.current = 0;
    selectedRef.current = index;
    setSelected(index);
    applyRotation(goal, true);
  }, [spans, applyRotation]);

  const pointerAngle = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    return (Math.atan2(x, -y) * 180) / Math.PI;
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    velocityRef.current = 0;
    dragRef.current = {
      id: event.pointerId,
      angle: pointerAngle(event),
      time: event.timeStamp,
      moved: 0,
      x: event.clientX,
      y: event.clientY,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) {
      return;
    }
    drag.moved = Math.max(
      drag.moved,
      Math.hypot(event.clientX - drag.x, event.clientY - drag.y)
    );
    if (drag.moved < TAP_SLOP) {
      return;
    }
    const angle = pointerAngle(event);
    const delta = wrap(angle - drag.angle);
    const dt = Math.max((event.timeStamp - drag.time) / 1000, 1 / 120);
    angleRef.current += delta;
    velocityRef.current = velocityRef.current * 0.6 + (delta / dt) * 0.4;
    drag.angle = angle;
    drag.time = event.timeStamp;

    if (!dragging) {
      setDragging(true);
    }
    applyRotation(angleRef.current, true);

    const underMarker = sliceAt(spans, -angleRef.current);
    if (underMarker !== selectedRef.current) {
      selectedRef.current = underMarker;
      setSelected(underMarker);
    }
  };

  const release = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) {
      return;
    }
    dragRef.current = null;
    setDragging(false);

    if (drag.moved < TAP_SLOP) {
      // A tap on the ring picks the slice under the finger; the middle is only a readout.
      const rect = event.currentTarget.getBoundingClientRect();
      const r = Math.hypot(
        event.clientX - rect.left - rect.width / 2,
        event.clientY - rect.top - rect.height / 2
      );
      if (r > ((R - STROKE) / SIZE) * rect.width) {
        turnTo(sliceAt(spans, pointerAngle(event) - angleRef.current));
      }
      return;
    }

    const v =
      event.timeStamp - drag.time > 80
        ? 0
        : Math.max(-1440, Math.min(1440, velocityRef.current));
    const rest = angleRef.current + v * PROJECT;
    turnTo(sliceAt(spans, -rest), rest);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (categories.length === 0) {
      return;
    }
    const step: Record<string, number> = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    };
    let next: number | null = null;
    if (event.key in step) {
      next =
        (selected + step[event.key] + categories.length) % categories.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = categories.length - 1;
    }
    if (next !== null) {
      event.preventDefault();
      turnTo(next);
    }
  };

  const current = categories[selected];
  const share = total && current ? (current.amount / total) * 100 : 0;
  const change = current?.change ?? 0;

  return (
    <div
      className={cn(
        "w-full rounded-3xl border-2 border-[#161514] dark:border-[#38332E] bg-white dark:bg-[#1C1A18] p-5 text-[#161514] dark:text-[#FAF8F5] shadow-[3px_3px_0px_0px_#161514] dark:shadow-[3px_3px_0px_0px_#000000]",
        className
      )}
    >
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-sm font-heading font-black tracking-tight text-[#161514] dark:text-[#FAF8F5]">
          {title}
        </p>
        <p className="font-mono font-black text-sm tabular-nums bg-[#CEF431] text-[#161514] px-2.5 py-0.5 rounded-lg border border-[#161514]">
          {money.format(total)}
        </p>
      </div>

      <div
        aria-label="Spending by category. Use the arrow keys to turn the ring."
        aria-valuemax={categories.length}
        aria-valuemin={1}
        aria-valuenow={selected + 1}
        aria-valuetext={
          current ? `${current.name}, ${money.format(current.amount)}` : ""
        }
        className={cn(
          "relative mx-auto mt-3 aspect-square w-full max-w-[240px] touch-none select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-4 dark:focus-visible:ring-offset-zinc-950",
          dragging ? "cursor-grabbing" : "cursor-grab"
        )}
        onKeyDown={handleKeyDown}
        onLostPointerCapture={release}
        onPointerCancel={release}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={release}
        role="slider"
        tabIndex={0}
      >
        {/* GPU-composited rotating ring layer (no 240Hz RAF loop) */}
        <div
          ref={ringLayerRef}
          className="absolute inset-0 will-change-transform motion-reduce:transition-none"
          style={{
            transform: `rotate(${angleRef.current.toFixed(2)}deg)`,
            transition: "transform 380ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <svg
            aria-hidden="true"
            className="size-full"
            viewBox={`0 0 ${SIZE} ${SIZE}`}
          >
            {spans.map((span, i) => {
              const category = categories[i];
              const on = i === selected;
              return (
                <path
                  className={cn(
                    "transition-opacity duration-200 ease-out",
                    category.stroke,
                    !on && "opacity-40 dark:opacity-50"
                  )}
                  d={arc(span.from + GAP / 2, span.to - GAP / 2)}
                  fill="none"
                  key={category.name}
                  strokeWidth={STROKE}
                />
              );
            })}
          </svg>
        </div>

        {/* The static top marker the ring turns slices to */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full"
          viewBox={`0 0 ${SIZE} ${SIZE}`}
        >
          <path
            className="fill-zinc-900 dark:fill-zinc-100"
            d={`M${C - 5} 2 L${C + 5} 2 L${C} 8 Z`}
          />
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <div
            className="starting:translate-y-1 starting:opacity-0 transition-[opacity,translate] duration-200 ease-out"
            key={current?.name}
          >
            <p className="flex items-center justify-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <span className={cn("size-1.5 rounded-full", current?.dot)} />
              {current?.name}
            </p>
            <p className="mt-0.5 font-semibold text-2xl tabular-nums tracking-tight">
              {current ? money.format(current.amount) : ""}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
              {share.toFixed(0)}% of total
            </p>
            <p
              className={cn(
                "mt-0.5 text-xs tabular-nums",
                change > 0 && "text-rose-600 dark:text-rose-400",
                change < 0 && "text-emerald-600 dark:text-emerald-400",
                change === 0 && "text-zinc-400 dark:text-zinc-500"
              )}
            >
              {change === 0
                ? "Same as last month"
                : `${change > 0 ? "▲" : "▼"} ${Math.abs(change).toFixed(1)}% vs last month`}
            </p>
          </div>
        </div>
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-1">
        {categories.map((category, i) => (
          <li key={category.name}>
            <button
              aria-pressed={i === selected}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-zinc-400",
                i === selected
                  ? "bg-zinc-100 dark:bg-zinc-900"
                  : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900/60 dark:hover:text-zinc-100"
              )}
              onClick={() => turnTo(i)}
              type="button"
            >
              <span
                aria-hidden="true"
                className={cn("size-2 shrink-0 rounded-full", category.dot)}
              />
              <span className="min-w-0 flex-1 truncate">{category.name}</span>
              <span className="tabular-nums">
                {wholeMoney.format(category.amount)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

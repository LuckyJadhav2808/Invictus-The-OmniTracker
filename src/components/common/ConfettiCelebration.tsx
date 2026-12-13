"use client";

/**
 * Redesigned GPU-Composited ConfettiCelebration
 * Replaces the full-viewport <canvas> + 90-particle per-frame draw loop
 * with 28 Neobrutalist geometric pieces animated on the GPU compositor thread
 * via Web Animations API (transform + opacity only). Zero RAF loop.
 */

import { useEffect, useMemo, useRef } from "react";

interface ConfettiCelebrationProps {
  active: boolean;
  onComplete?: () => void;
}

const CELEBRATION_COLORS = [
  "#CEF431", // Neon lime
  "#03D26F", // Emerald
  "#FF4343", // Hazard coral
  "#FFB800", // Trophy gold
  "#38BDF8", // Cyan
  "#161514", // Carbon ink
];

const PIECE_COUNT = 28;

interface PieceSpec {
  id: number;
  startXPercent: number;
  w: number;
  h: number;
  color: string;
  dx: number;
  peakY: number;
  endY: number;
  rot0: number;
  rot1: number;
  duration: number;
}

export function ConfettiCelebration({ active, onComplete }: ConfettiCelebrationProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Deterministic burst geometry per activation without Math.random during render
  const pieces = useMemo<PieceSpec[]>(() => {
    if (!active) return [];
    return Array.from({ length: PIECE_COUNT }, (_, i) => {
      const t = i / (PIECE_COUNT - 1);
      const spread = (t - 0.5) * 2; // -1 .. 1
      const jitter = ((i * 37) % 11) / 11 - 0.5;
      const dx = spread * 220 + jitter * 90;
      const peakY = -(120 + ((i * 53) % 110));
      const endY = 380 + ((i * 71) % 180);
      const rot0 = (i * 47) % 360;
      const rot1 = rot0 + (spread >= 0 ? 1 : -1) * (240 + ((i * 29) % 220));
      return {
        id: i,
        startXPercent: 35 + ((i * 19) % 30),
        w: 7 + (i % 4) * 2,
        h: 10 + (i % 3) * 3,
        color: CELEBRATION_COLORS[i % CELEBRATION_COLORS.length],
        dx,
        peakY,
        endY,
        rot0,
        rot1,
        duration: 1150 + (i % 5) * 85,
      };
    });
  }, [active]);

  useEffect(() => {
    if (!active) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      onCompleteRef.current?.();
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const nodes = Array.from(container.children) as HTMLElement[];
    const animations: Animation[] = [];

    nodes.forEach((el, i) => {
      const p = pieces[i];
      if (!p || typeof el.animate !== "function") return;

      const anim = el.animate(
        [
          {
            transform: `translate3d(0, 0, 0) rotate(${p.rot0}deg) scale(0.95)`,
            opacity: 1,
            offset: 0,
          },
          {
            transform: `translate3d(${(p.dx * 0.55).toFixed(1)}px, ${p.peakY.toFixed(1)}px, 0) rotate(${((p.rot0 + p.rot1) * 0.5).toFixed(0)}deg) scale(1)`,
            opacity: 1,
            offset: 0.36,
          },
          {
            transform: `translate3d(${p.dx.toFixed(1)}px, ${p.endY.toFixed(1)}px, 0) rotate(${p.rot1.toFixed(0)}deg) scale(0.95)`,
            opacity: 0,
            offset: 1,
          },
        ],
        {
          duration: p.duration,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      );
      animations.push(anim);
    });

    let cancelled = false;
    const maxDuration = pieces.reduce((m, p) => Math.max(m, p.duration), 1200);

    if (animations.length > 0) {
      Promise.allSettled(animations.map((a) => a.finished)).then(() => {
        if (!cancelled) {
          onCompleteRef.current?.();
        }
      });
    } else {
      const fallbackTimer = setTimeout(() => {
        if (!cancelled) onCompleteRef.current?.();
      }, maxDuration);
      return () => {
        cancelled = true;
        clearTimeout(fallbackTimer);
      };
    }

    return () => {
      cancelled = true;
      animations.forEach((a) => a.cancel());
    };
  }, [active, pieces]);

  if (!active) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden"
      aria-hidden="true"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute border border-[#161514] rounded-[2px] will-change-transform"
          style={{
            left: `${p.startXPercent}%`,
            top: "35%",
            width: p.w,
            height: p.h,
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  );
}

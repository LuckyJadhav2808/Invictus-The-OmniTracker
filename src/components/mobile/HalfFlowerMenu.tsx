"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useId,
} from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { soundFX } from "@/components/shared/SoundFX";
import { getContextQuickActions } from "@/lib/navigation/quick-actions";

export interface FlowerPetalItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ElementType;
  bgClass: string;
  textClass: string;
  borderClass?: string;
  onClick: () => void;
}

export interface HalfFlowerMenuProps {
  className?: string;
  onOpenActionSheet?: () => void;
}

export function HalfFlowerMenu({
  className,
  onOpenActionSheet,
}: HalfFlowerMenuProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const petalRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Context-aware petals based on active space (High-Frequency Micro-Actions)
  const petals: FlowerPetalItem[] = getContextQuickActions(pathname, (href) => router.push(href));
  const petalCount = petals.length;

  // Orbit geometry: 180° upward semi-circular arc
  // Theta angles: 0° is straight UP.
  // We distribute symmetrically from -67.5° to +67.5°
  // Radius R = 86px
  const orbitRadius = 98;
  const angleSpread = 116; // keeps outer petal labels cleanly above the bottom pill
  const step = petalCount > 1 ? angleSpread / (petalCount - 1) : 0;
  const startAngle = -angleSpread / 2; // -67.5°

  const toggleMenu = useCallback(() => {
    soundFX.playPop();
    soundFX.vibrate(20);
    setIsOpen((prev) => !prev);
  }, []);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    toggleBtnRef.current?.focus();
  }, []);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeMenu();
    }
  };

  // Close on outside pointer down
  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutsideClick);
    return () => document.removeEventListener("pointerdown", handleOutsideClick);
  }, [isOpen]);

  // Focus first petal on open
  useEffect(() => {
    if (isOpen) {
      petalRefs.current[0]?.focus();
    }
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className={cn("relative flex items-center justify-center select-none", className)}
      onKeyDown={handleKeyDown}
    >
      {/* 1. Full-Viewport Atmospheric Dim Backdrop (portaled out of backdrop-blur BottomNav pill) */}
      {mounted &&
        isOpen &&
        createPortal(
          <div
            className="fixed inset-0 bg-black/45 dark:bg-black/65 backdrop-blur-xs z-[39] lg:hidden animate-in fade-in-0 duration-150"
            onClick={closeMenu}
            aria-hidden="true"
          />,
          document.body
        )}

      {/* 2. Half-Flower Petals Arc */}
      <ul
        id={menuId}
        role="menu"
        aria-label="Quick Action Flower Menu"
        aria-orientation="horizontal"
        inert={!isOpen ? true : undefined}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-50 m-0 p-0 list-none"
      >
        {petals.map((petal, index) => {
          const Icon = petal.icon;
          const thetaDeg = startAngle + index * step; // angle from straight UP
          const thetaRad = (thetaDeg * Math.PI) / 180;
          const deltaX = Math.round(orbitRadius * Math.sin(thetaRad));
          const deltaY = Math.round(-orbitRadius * Math.cos(thetaRad));

          const openDelay = index * 20;
          const closeDelay = (petalCount - 1 - index) * 12;

          return (
            <li
              key={petal.id}
              role="none"
              className={cn(
                "absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center transition-all duration-200 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] motion-reduce:transition-none",
                isOpen
                  ? "pointer-events-auto opacity-100 scale-100"
                  : "pointer-events-none opacity-0 scale-50"
              )}
              style={{
                transform: isOpen
                  ? `translate(${deltaX}px, ${deltaY}px) scale(1)`
                  : "translate(0px, 0px) scale(0.4)",
                transitionDelay: isOpen ? `${openDelay}ms` : `${closeDelay}ms`,
              }}
            >
              {/* Petal Circular Action Button */}
              <button
                ref={(el) => {
                  petalRefs.current[index] = el;
                }}
                type="button"
                role="menuitem"
                aria-label={petal.label}
                tabIndex={isOpen ? 0 : -1}
                onClick={() => {
                  soundFX.playPop();
                  soundFX.vibrate(25);
                  closeMenu();
                  petal.onClick();
                }}
                className={cn(
                  "size-12 rounded-full flex items-center justify-center shadow-[0_6px_18px_rgba(27,25,23,0.14)] active:scale-95 cursor-pointer transition-transform hover:scale-105 border-0",
                  petal.bgClass,
                  petal.textClass
                )}
              >
                <Icon className="size-5 stroke-[2.2]" />
              </button>

              <span className="mt-1.5 px-2 py-0.5 bg-[var(--ink)] text-[var(--canvas)] font-semibold text-[10px] rounded-full shadow-sm pointer-events-none whitespace-nowrap">
                {petal.shortLabel || petal.label}
              </span>
            </li>
          );
        })}
      </ul>

      {/* 3. Center Circular Charcoal + Button */}
      <button
        ref={toggleBtnRef}
        type="button"
        onClick={toggleMenu}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={menuId}
        aria-label={isOpen ? "Close Quick Actions Menu" : "Open Quick Actions Menu"}
        className={cn(
          "relative z-50 size-12 rounded-full active:scale-95 flex items-center justify-center cursor-pointer transition-all duration-200 bg-[var(--ink)] text-[var(--canvas)]",
          isOpen ? "rotate-45 scale-105" : "rotate-0 hover:opacity-90"
        )}
      >
        <Plus className="size-5.5 stroke-[2.5] transition-transform duration-200" />
      </button>
    </div>
  );
}

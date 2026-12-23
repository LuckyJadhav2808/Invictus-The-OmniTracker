"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckSquare, Dumbbell, Utensils, BarChart2 } from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

export interface SubNavTab {
  id: string;
  label: string;
  shortLabel?: string;
  href?: string;
  icon?: React.ElementType;
  badge?: React.ReactNode;
}

export interface SegmentedSubNavProps {
  tabs?: SubNavTab[];
  value?: string;
  onValueChange?: (val: string) => void;
  className?: string;
  sticky?: boolean;
}

export const DEFAULT_HABITS_TABS: SubNavTab[] = [
  { id: "habits", label: "Habits", shortLabel: "Habits", href: "/goals", icon: CheckSquare },
  { id: "gym", label: "Gym", shortLabel: "Gym", href: "/goals/gym", icon: Dumbbell },
  { id: "nutrition", label: "Diet", shortLabel: "Diet", href: "/goals/nutrition", icon: Utensils },
  { id: "analytics", label: "Stats", shortLabel: "Stats", href: "/goals/analytics", icon: BarChart2 },
];

export function SegmentedSubNav({
  tabs = DEFAULT_HABITS_TABS,
  value,
  onValueChange,
  className,
  sticky = false,
}: SegmentedSubNavProps) {
  const pathname = usePathname();

  const isTabActive = (tab: SubNavTab) => {
    if (value !== undefined) {
      return tab.id === value;
    }
    if (!tab.href) return false;
    if (tab.href === "/goals") {
      return pathname === "/goals";
    }
    return pathname.startsWith(tab.href);
  };

  const handleTabClick = (tabId: string) => {
    soundFX.playPop();
    soundFX.vibrate(10);
    onValueChange?.(tabId);
  };

  return (
    <nav
      aria-label="Sub Navigation"
      className={cn(
        sticky ? "sticky top-[calc(52px+env(safe-area-inset-top,0px))] z-20" : "relative z-auto",
        "w-full px-5 bg-[var(--canvas)]/95 backdrop-blur-md border-b border-[var(--ink)]/10 select-none transition-colors",
        className
      )}
    >
      <div className="flex items-center gap-6 overflow-x-auto no-scrollbar scroll-smooth">
        {tabs.map((tab) => {
          const active = isTabActive(tab);
          const content = (
            <>
              <span className="whitespace-nowrap">{tab.shortLabel || tab.label}</span>
              {tab.badge}
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute left-0 right-0 bottom-0 h-[3px] rounded-full bg-[var(--ink)] transition-all duration-200 ease-out",
                  active ? "opacity-100 scale-x-100" : "opacity-0 scale-x-50"
                )}
              />
            </>
          );

          const classes = cn(
            "relative pb-3 pt-2 text-[15.5px] tracking-[-0.01em] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0",
            active
              ? "font-semibold text-[var(--ink)]"
              : "font-medium text-[var(--ink)]/45 hover:text-[var(--ink)]/75"
          );

          if (value !== undefined && onValueChange) {
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabClick(tab.id)}
                aria-current={active ? "page" : undefined}
                className={classes}
              >
                {content}
              </button>
            );
          }

          return (
            <Link
              key={tab.id}
              href={tab.href || "#"}
              onClick={() => handleTabClick(tab.id)}
              aria-current={active ? "page" : undefined}
              className={classes}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

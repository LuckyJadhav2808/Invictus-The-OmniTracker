"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface UnderlineTabItem<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

export interface UnderlineTabsProps<T extends string = string> {
  tabs: UnderlineTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  fullWidth?: boolean;
}

/**
 * Clean inline underline tabs matching the detail screen reference ("Today | History").
 * Zero boxed pills or heavy borders.
 */
export function UnderlineTabs<T extends string = string>({
  tabs,
  value,
  onChange,
  className,
  fullWidth = false,
}: UnderlineTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        "flex items-center border-b border-[var(--ink)]/12",
        fullWidth ? "w-full" : "gap-6 overflow-x-auto no-scrollbar",
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.value)}
            className={cn(
              "relative pb-3 pt-1 text-[16px] tracking-[-0.01em] whitespace-nowrap transition-colors duration-150 cursor-pointer select-none",
              fullWidth && "flex-1 text-center",
              isActive
                ? "font-semibold text-[var(--ink)]"
                : "font-medium text-[var(--ink)]/45 hover:text-[var(--ink)]/75"
            )}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span className="ml-1.5 text-[12px] font-mono opacity-70">
                {tab.count}
              </span>
            )}
            <span
              className={cn(
                "pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-0 h-[3px] rounded-full bg-[var(--ink)] transition-all duration-200 ease-out",
                isActive ? "w-14 opacity-100" : "w-0 opacity-0"
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

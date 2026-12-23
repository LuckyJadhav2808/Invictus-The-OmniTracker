"use client";

import React from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface GroupedListCardProps
  extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

/**
 * Borderless pure white rounded-[24px] grouped card container.
 * Uses subtle 1px internal dividers (#F0ECE6) instead of nested borders.
 */
export function GroupedListCard({
  className,
  children,
  ...props
}: GroupedListCardProps) {
  return (
    <div
      className={cn(
        "rounded-[24px] bg-[var(--surface)] overflow-hidden divide-y divide-[var(--divider)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface GroupedListRowProps {
  icon?: React.ReactNode;
  iconBg?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  right?: React.ReactNode;
  showChevron?: boolean;
  destructive?: boolean;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
}

export function GroupedListRow({
  icon,
  iconBg = "bg-[var(--surface-recessed)]",
  title,
  subtitle,
  right,
  showChevron = false,
  destructive = false,
  onClick,
  className,
  disabled = false,
}: GroupedListRowProps) {
  const isInteractive = Boolean(onClick) && !disabled;
  const Comp = isInteractive ? "button" : "div";

  return (
    <Comp
      type={isInteractive ? "button" : undefined}
      onClick={isInteractive ? onClick : undefined}
      disabled={isInteractive ? disabled : undefined}
      className={cn(
        "w-full flex items-center gap-3.5 px-4 py-3.5 text-left transition-colors duration-150 min-h-[56px]",
        isInteractive &&
          "cursor-pointer hover:bg-[var(--surface-hover)] active:bg-[var(--surface-recessed)]/70",
        destructive && "justify-center text-center",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      {icon && !destructive && (
        <span
          className={cn(
            "size-9 rounded-full flex items-center justify-center shrink-0 text-base",
            iconBg
          )}
        >
          {icon}
        </span>
      )}

      <div className={cn("min-w-0 flex-1", destructive && "flex-none")}>
        <div
          className={cn(
            "text-[15.5px] font-medium leading-snug tracking-[-0.01em] truncate",
            destructive ? "text-[var(--danger)]" : "text-[var(--ink)]"
          )}
        >
          {title}
        </div>
        {subtitle && (
          <div className="text-[13px] text-[var(--ink-muted)] leading-snug truncate mt-0.5">
            {subtitle}
          </div>
        )}
      </div>

      {right && <div className="shrink-0 flex items-center">{right}</div>}

      {showChevron && !destructive && (
        <ChevronRight className="size-4.5 text-[var(--ink-tertiary)] shrink-0 stroke-[2.2]" />
      )}
    </Comp>
  );
}

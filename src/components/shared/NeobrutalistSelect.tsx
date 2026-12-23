"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Check, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "@/components/money/MoneyQuickActionsAndCards";

export interface NeobrutalistOption {
  value: string;
  label: string;
  icon?: string | React.ReactNode;
  badge?: string;
  disabled?: boolean;
}

interface NeobrutalistSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: NeobrutalistOption[];
  placeholder?: string;
  className?: string;
  size?: "sm" | "md";
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
}

function OptionIcon({
  icon,
  className = "size-3.5",
}: {
  icon?: string | React.ReactNode;
  className?: string;
}) {
  if (!icon) return null;
  if (React.isValidElement(icon)) {
    return (
      <span className="shrink-0 inline-flex items-center justify-center">
        {icon}
      </span>
    );
  }
  if (typeof icon === "string") {
    const isEmoji = /\p{Extended_Pictographic}/u.test(icon) && icon.length <= 4;
    if (isEmoji) {
      return <span className="shrink-0 leading-none">{icon}</span>;
    }
    return (
      <CategoryIcon name={icon} className={cn(className, "shrink-0")} />
    );
  }
  return null;
}

export function NeobrutalistSelect({
  value,
  onChange,
  options,
  placeholder = "Select an option",
  className,
  size = "md",
  searchable,
  searchPlaceholder = "Filter options...",
  disabled = false,
}: NeobrutalistSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);
  const isSearchEnabled = searchable ?? options.length >= 7;

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase().trim();
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setHighlightedIndex(-1);
      if (isSearchEnabled && searchInputRef.current) {
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    } else {
      setSearchQuery("");
    }
  }, [isOpen, isSearchEnabled]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredOptions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredOptions.length - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        const target = filteredOptions[highlightedIndex];
        if (!target.disabled) {
          onChange(target.value);
          setIsOpen(false);
        }
      }
    }
  };

  const isSmall = size === "sm";

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={cn("relative w-full text-left", className)}
    >
      {/* Trigger Button */}
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        disabled={disabled}
        onClick={() => {
          if (!disabled) setIsOpen(!isOpen);
        }}
        className={cn(
          "w-full bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] font-semibold transition-all cursor-pointer flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-[#1B1917] dark:focus:ring-[var(--pastel-mint)] border border-[#ECE7DF] dark:border-white/10 hover:bg-[#F3EFE8] dark:hover:bg-[#302D2A]",
          isSmall
            ? "h-8 px-3 text-[11.5px] rounded-full"
            : "h-11 px-4 text-[13.5px] rounded-[16px]",
          disabled && "opacity-50 cursor-not-allowed pointer-events-none"
        )}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1 truncate">
          {selectedOption ? (
            <>
              <OptionIcon
                icon={selectedOption.icon}
                className={isSmall ? "size-3" : "size-4"}
              />
              <span className="truncate whitespace-nowrap">
                {selectedOption.label}
              </span>
              {selectedOption.badge && (
                <span className="ml-0.5 text-[10px] px-2 py-0.5 bg-white dark:bg-white/10 rounded-full font-mono text-[#57524C] dark:text-[#B3ACA2]">
                  {selectedOption.badge}
                </span>
              )}
            </>
          ) : (
            <span className="text-[#8E877E] dark:text-[#8A837A] font-normal">
              {placeholder}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "text-[#57524C] dark:text-[#B3ACA2] shrink-0 transition-transform duration-200",
            isSmall ? "size-3.5" : "size-4",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div
          role="listbox"
          ref={listboxRef}
          className={cn(
            "absolute left-0 top-[calc(100%+6px)] z-50 bg-white dark:bg-[#1B1A18] border border-[#ECE7DF] dark:border-white/10 p-1.5 shadow-[0_12px_32px_rgba(27,25,23,0.14)] max-h-60 overflow-y-auto space-y-0.5 animate-in fade-in-50 zoom-in-95 duration-100 min-w-full sm:min-w-[200px] w-max max-w-[92vw] rounded-[20px]",
            isSmall && "rounded-[16px] p-1"
          )}
        >
          {isSearchEnabled && (
            <div className="relative pb-1.5 mb-1 border-b border-[#F0ECE6] dark:border-white/10">
              <Search className="absolute left-3 top-[14px] size-3.5 text-[#8E877E] pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-[#FAF7F2] dark:bg-[#262422] pl-8 pr-7 py-1.5 text-[12px] text-[#1B1917] dark:text-[#F4EFE6] placeholder:text-[#8E877E] rounded-full focus:outline-none focus:ring-2 focus:ring-[#1B1917] dark:focus:ring-[var(--pastel-mint)]"
                onClick={(e) => e.stopPropagation()}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear filter"
                  className="absolute right-2.5 top-[13px] p-0.5 text-[#8E877E] hover:text-[#1B1917] dark:hover:text-[#F4EFE6] cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )}

          {filteredOptions.length === 0 ? (
            <div className="p-3 text-center text-[12.5px] text-[#57524C] dark:text-[#B3ACA2]">
              No matching options
            </div>
          ) : (
            filteredOptions.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIndex;

              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-[14px] text-[13px] font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer",
                    isSelected
                      ? "bg-[var(--pastel-mint)]/35 dark:bg-[var(--pastel-mint)]/20 text-[#1B1917] dark:text-[#F4EFE6] font-semibold"
                      : isHighlighted
                      ? "bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6]"
                      : "text-[#1B1917] dark:text-[#F4EFE6] hover:bg-[#FAF7F2] dark:hover:bg-[#262422]",
                    opt.disabled && "opacity-40 cursor-not-allowed"
                  )}
                >
                  <span className="flex items-center gap-2 truncate">
                    <OptionIcon icon={opt.icon} className="size-3.5" />
                    <span className="truncate">{opt.label}</span>
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {opt.badge && (
                      <span className="text-[10px] px-2 py-0.5 bg-[#FAF7F2] dark:bg-white/10 rounded-full font-mono text-[#57524C] dark:text-[#B3ACA2]">
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && (
                      <Check className="size-3.5 stroke-[2.5] text-[#2F855A] dark:text-[#8AD4A0] shrink-0" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

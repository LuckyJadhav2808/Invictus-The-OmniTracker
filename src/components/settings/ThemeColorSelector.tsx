"use client";

import { useColorTheme, ColorThemeId } from "@/lib/hooks/useColorTheme";
import { cn } from "@/lib/utils";
import { Check, Palette } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";

interface ThemeColorSelectorProps {
  className?: string;
}

export function ThemeColorSelector({ className }: ThemeColorSelectorProps) {
  const { colorTheme, setColorTheme, themes, mounted } = useColorTheme();

  if (!mounted) {
    return (
      <div className={cn("grid grid-cols-1 sm:grid-cols-2 gap-3", className)}>
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 rounded-[20px] bg-[#FAF7F2] dark:bg-[#262422] animate-pulse"
          />
        ))}
      </div>
    );
  }

  const handleSelect = (id: ColorThemeId, name: string) => {
    setColorTheme(id);
    strobiToast.today(`Theme set to ${name}`, {
      quip: "Fresh coat of paint looks great!",
    });
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div>
        <span className="text-[13px] font-semibold text-[#1B1917] dark:text-[#F4EFE6] flex items-center gap-2">
          <Palette className="size-4 text-[#D99B26]" />
          <span>Accent Palette</span>
        </span>
        <p className="text-[12px] text-[#57524C] dark:text-[#B3ACA2] mt-0.5">
          Pair warm cream or obsidian surfaces with your preferred button accent.
        </p>
      </div>

      <div
        className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
        role="radiogroup"
        aria-label="Color theme palette selector"
      >
        {themes.map((t) => {
          const isSelected = colorTheme === t.id;

          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => handleSelect(t.id, t.name)}
              className={cn(
                "text-left p-4 rounded-[20px] transition-all cursor-pointer flex flex-col justify-between gap-3 active:scale-[0.99]",
                isSelected
                  ? "bg-white dark:bg-[#262422] ring-2 ring-[#1B1917] dark:ring-[var(--pastel-mint)] shadow-[0_6px_18px_rgba(27,25,23,0.08)]"
                  : "bg-[#FAF7F2] dark:bg-[#1B1A18] hover:bg-white dark:hover:bg-[#262422]"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[13.5px] text-[#1B1917] dark:text-[#F4EFE6]">
                      {t.name}
                    </span>
                    {t.id === "classic" && (
                      <span className="px-2 py-0.5 rounded-full bg-[var(--pastel-mint)]/30 text-[#2F855A] dark:text-[#8AD4A0] font-mono text-[10px] font-medium">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-[11.5px] text-[#57524C] dark:text-[#B3ACA2] truncate mt-0.5">
                    {t.tagline}
                  </p>
                </div>

                <span
                  className={cn(
                    "size-5.5 rounded-full flex items-center justify-center shrink-0 transition-colors",
                    isSelected
                      ? "bg-[#1B1917] dark:bg-[var(--pastel-mint)] text-[#FAF7F2] dark:text-[#141210]"
                      : "bg-[#E8E2D9] dark:bg-white/10 text-transparent"
                  )}
                >
                  <Check className="size-3 stroke-[3]" />
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#ECE7DF] dark:border-white/10">
                <div className="flex items-center gap-1.5">
                  <span
                    className="size-3.5 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: t.swatches.canvas }}
                    title="Canvas"
                  />
                  <span
                    className="size-3.5 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: t.swatches.ink }}
                    title="Ink"
                  />
                  <span
                    className="size-3.5 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: t.swatches.accent }}
                    title={t.name}
                  />
                </div>

                <span
                  className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold"
                  style={{
                    backgroundColor: t.buttonPreview.bg,
                    color: t.buttonPreview.fg,
                  }}
                >
                  {t.buttonPreview.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import { cn } from "@/lib/utils";

interface InvictusLoadingScreenProps {
  message?: string;
  submessage?: string;
  fullscreen?: boolean;
}

/**
 * Invictus Strobi Splash Screen (Web / Hydration Gate)
 * Matches the native Android Option A splash pixel-for-pixel:
 * - Day mode: Warm Cream (#FAF7F2) + die-cut Strobi sticker + INVICTUS wordmark
 * - Night mode: Velvet Obsidian (#111110) + die-cut Strobi sticker + INVICTUS wordmark
 * Zero flash, zero old lime monolith, seamless native-to-web handoff.
 */
export function InvictusLoadingScreen({
  message,
  submessage,
  fullscreen = true,
}: InvictusLoadingScreenProps) {
  return (
    <div
      suppressHydrationWarning
      className={cn(
        "flex flex-col items-center justify-center bg-[#FAF7F2] dark:bg-[#111110] text-[#1B1917] dark:text-[#FAF7F2] transition-colors select-none",
        fullscreen ? "min-h-screen w-full fixed inset-0 z-50" : "h-full w-full py-16"
      )}
    >
      <div
        suppressHydrationWarning
        className="flex flex-col items-center gap-4 animate-in fade-in duration-150"
      >
        {/* Die-Cut Strobi Sticker (exact match to native Android splash_strobi_icon) */}
        <svg
          viewBox="0 0 512 512"
          className="size-28 sm:size-32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Tiny Sparkle Star Accent */}
          <path
            d="M396 118L403.5 139.5L425 147L403.5 154.5L396 176L388.5 154.5L367 147L388.5 139.5Z"
            fill="#F3D87B"
          />
          {/* Die-Cut Sticker Backing */}
          <g>
            <path d="M256 174V112" stroke="#FFFFFF" strokeWidth="58" strokeLinecap="round" />
            <circle cx="256" cy="108" r="46" fill="#FFFFFF" />
            <circle cx="256" cy="294" r="158" fill="#FFFFFF" />
          </g>
          {/* Antenna Stem & Gold Orb */}
          <path d="M256 174V114" stroke="#1B1917" strokeWidth="22" strokeLinecap="round" />
          <circle cx="256" cy="108" r="28" fill="#E6BA62" />
          <circle cx="247" cy="99" r="7" fill="#FAF7F2" opacity="0.65" />
          {/* Main Sunlit Sky Body */}
          <circle cx="256" cy="294" r="130" fill="#67C7E4" />
          {/* Soft Paper-Cut Top Highlight Arc */}
          <path
            d="M174 232C194 201 224 186 256 186"
            stroke="#FFFFFF"
            strokeWidth="20"
            strokeLinecap="round"
            opacity="0.48"
          />
          {/* Warm Expressive Eyes */}
          <circle cx="212" cy="292" r="20" fill="#1B1917" />
          <circle cx="300" cy="292" r="20" fill="#1B1917" />
          {/* Rosy Coral Blush Cheeks */}
          <ellipse cx="176" cy="326" rx="22" ry="14" fill="#F2A79A" opacity="0.92" />
          <ellipse cx="336" cy="326" rx="22" ry="14" fill="#F2A79A" opacity="0.92" />
          {/* Confident Warm Smile */}
          <path
            d="M218 338C234 362 278 362 294 338"
            stroke="#1B1917"
            strokeWidth="18"
            strokeLinecap="round"
          />
        </svg>

        {/* Wordmark (matches native Android splash PNGs) */}
        <div className="text-center space-y-0.5">
          <p className="font-sans font-black text-[18px] tracking-[0.14em] text-[#1B1917] dark:text-[#FAF7F2]">
            INVICTUS
          </p>
          <p className="font-sans font-bold text-[10px] tracking-[0.2em] text-[#1B1917]/50 dark:text-[#FAF7F2]/50">
            OMNITRACKER
          </p>
        </div>

        {/* Optional Contextual Message */}
        {message && (
          <div className="text-center space-y-1 pt-2 animate-in fade-in duration-200">
            <p className="text-xs font-sans font-semibold text-[#1B1917] dark:text-[#FAF7F2]">
              {message}
            </p>
            {submessage && (
              <p className="text-[11px] font-sans text-[#57524C] dark:text-[#B0A99F]">
                {submessage}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export { InvictusLoadingScreen as InvictusSplashScreen };

export function InvictusInlineLoader({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizeClasses = {
    sm: "size-4 border-[1.5px]",
    md: "size-5 border-2",
    lg: "size-6 border-2.5",
  };

  return (
    <div
      className={cn(
        "rounded-full border-[#1B1917]/20 dark:border-white/20 border-t-[#1B1917] dark:border-t-[#67C7E4] animate-spin inline-block",
        sizeClasses[size]
      )}
    />
  );
}

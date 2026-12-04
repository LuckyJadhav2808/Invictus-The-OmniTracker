"use client";

import { cn } from "@/lib/utils";

interface InvictusLoadingScreenProps {
  message?: string;
  submessage?: string;
  fullscreen?: boolean;
}

/**
 * Invictus Minimal Sovereign Icon Splash Screen
 * Pure, calm native-app splash screen benchmarked against Apple iOS / Linear.
 * - Zero noisy "INITIALIZING INVICTUS OS" or terminal telemetry by default
 * - Zero distracting outer spinning wheels
 * - Centerpiece: Sovereign Roman Monolith squircle icon with high-contrast electric lime mark
 * - Hardware-accelerated smooth entrance with subtle, calm breathing pulse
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
        "flex flex-col items-center justify-center bg-[#161514] transition-colors select-none",
        fullscreen ? "min-h-screen w-full fixed inset-0 z-50" : "h-full w-full py-16"
      )}
    >
      <div suppressHydrationWarning className="flex flex-col items-center space-y-4 animate-in fade-in duration-150">
        {/* Native-Style Centered Machined Monolith Mark (matches Android SplashScreen) */}
        <div suppressHydrationWarning className="relative size-22 sm:size-24 rounded-[26px] bg-[#161514] border border-[#2A2724] flex items-center justify-center overflow-hidden">
          <svg
            viewBox="0 0 512 512"
            className="size-16 sm:size-18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g transform="translate(256, 256)">
              <path d="M -96 -144 H 72 L 96 -120 V -96 H -96 Z" fill="#CEF431" />
              <rect x="-34" y="-76" width="68" height="152" rx="8" fill="#CEF431" />
              <path d="M -96 96 H 96 V 144 H -72 L -96 120 Z" fill="#CEF431" />
            </g>
          </svg>
        </div>

        {/* Optional Contextual Message (Only rendered if caller explicitly provides one) */}
        {message && (
          <div className="text-center space-y-1 pt-1 animate-in fade-in duration-200">
            <p className="text-xs font-mono font-bold tracking-widest uppercase text-[#FAF8F5]">
              {message}
            </p>
            {submessage && (
              <p className="text-[11px] font-mono text-[#A8A29E]">
                {submessage}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Alias export for semantic clarity
 */
export { InvictusLoadingScreen as InvictusSplashScreen };

/**
 * Compact inline loader for buttons and action triggers
 */
export function InvictusInlineLoader({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizeClasses = {
    sm: "size-4 border-[1.5px]",
    md: "size-5 border-2",
    lg: "size-6 border-2.5",
  };

  return (
    <div
      className={cn(
        "rounded-full border-[#161514]/20 dark:border-white/20 border-t-[#161514] dark:border-t-[#CEF431] animate-spin inline-block",
        sizeClasses[size]
      )}
    />
  );
}

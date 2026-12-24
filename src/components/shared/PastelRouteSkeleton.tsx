"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type PastelSkeletonVariant =
  | "today"
  | "goals"
  | "goals-gold"
  | "goals-sky"
  | "goals-lavender"
  | "goals-butter"
  | "goals-mint"
  | "tasks"
  | "kanban"
  | "money"
  | "analytics"
  | "profile"
  | "settings";

function Shimmer({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-full bg-[#1B1917]/10 animate-pulse will-change-[opacity]",
        className
      )}
    />
  );
}

function WhiteCard({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("rounded-[24px] bg-surface/90 p-5", className)}>
      {children}
    </div>
  );
}

export function resolveSkeletonVariant(pathname: string): PastelSkeletonVariant {
  if (pathname.startsWith("/today")) return "today";
  if (pathname.startsWith("/goals/gym")) return "goals-gold";
  if (pathname.startsWith("/goals/recovery")) return "goals-lavender";
  if (pathname.startsWith("/goals/body")) return "goals-lavender";
  if (pathname.startsWith("/goals/reminders")) return "goals-butter";
  if (pathname.startsWith("/goals/streaks")) return "goals-mint";
  if (
    pathname.startsWith("/goals/nutrition") ||
    pathname.startsWith("/goals/water") ||
    pathname.startsWith("/goals/new") ||
    pathname.startsWith("/goals/habits")
  ) {
    return "goals-sky";
  }
  if (pathname.startsWith("/goals/")) return "goals-gold";
  if (pathname.startsWith("/goals")) return "goals";
  if (pathname.startsWith("/tasks/kanban")) return "kanban";
  if (pathname.startsWith("/tasks")) return "tasks";
  if (pathname.startsWith("/money")) return "money";
  if (pathname.startsWith("/analytics")) return "analytics";
  if (pathname.startsWith("/profile")) return "profile";
  if (pathname.startsWith("/settings")) return "settings";
  return "today";
}

const BG_MAP: Record<PastelSkeletonVariant, string> = {
  today: "bg-[var(--pastel-gold)]",
  goals: "bg-[var(--pastel-sky)]",
  "goals-gold": "bg-[var(--pastel-gold)]",
  "goals-sky": "bg-[var(--pastel-sky)]",
  "goals-lavender": "bg-[var(--pastel-lavender)]",
  "goals-butter": "bg-[var(--pastel-butter)]",
  "goals-mint": "bg-[var(--pastel-mint)]",
  tasks: "bg-[var(--pastel-coral)]",
  kanban: "bg-[var(--pastel-coral)]",
  money: "bg-[var(--pastel-mint)]",
  analytics: "bg-[var(--pastel-lavender)]",
  profile: "bg-[var(--pastel-butter)]",
  settings: "bg-[var(--pastel-butter)]",
};

export function PastelRouteSkeleton({ variant }: { variant?: PastelSkeletonVariant }) {
  const pathname = usePathname() || "/today";
  const resolved = variant || resolveSkeletonVariant(pathname);
  const bg = BG_MAP[resolved];

  // Hub layout: Today / Goals / Tasks / Money
  if (resolved === "today" || resolved === "goals" || resolved === "tasks" || resolved === "money") {
    return (
      <div className={cn("min-h-[100dvh] w-full pb-28 lg:pb-12", bg)} aria-busy="true" aria-label="Loading">
        <div className="mx-auto w-full max-w-[1040px] px-5 sm:px-8 pt-4 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div className="size-11 rounded-full bg-surface/85 lg:hidden animate-pulse" />
            <div className="hidden lg:block" />
            <div className="flex items-center gap-2">
              <div className="hidden lg:block h-11 w-28 rounded-full bg-surface/85 animate-pulse" />
              <div className="size-11 rounded-full bg-surface/85 animate-pulse" />
            </div>
          </div>

          <div className="flex items-start justify-between gap-4">
            <div className="space-y-3">
              <Shimmer className="h-12 w-52 sm:w-72 rounded-[14px]" />
              <Shimmer className="h-4 w-44" />
            </div>
            <div className="size-14 sm:size-16 rounded-full bg-surface/80 animate-pulse shrink-0" />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
            <WhiteCard className="h-32 sm:h-36 flex flex-col justify-between bg-surface/75">
              <Shimmer className="h-4 w-24" />
              <Shimmer className="h-9 w-20 rounded-[10px]" />
            </WhiteCard>
            <WhiteCard className="hidden lg:flex h-36 flex-col justify-between">
              <Shimmer className="h-4 w-28" />
              <Shimmer className="h-9 w-16 rounded-[10px]" />
            </WhiteCard>
            <WhiteCard className="h-32 sm:h-36 flex flex-col justify-between">
              <Shimmer className="h-4 w-24" />
              <Shimmer className="h-9 w-20 rounded-[10px]" />
            </WhiteCard>
          </div>

          <div className="space-y-2.5 pt-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <WhiteCard key={i} className="h-17 flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="size-8 rounded-full bg-[#1B1917]/10 animate-pulse" />
                  <div className="space-y-1.5">
                    <Shimmer className="h-3.5 w-36 sm:w-48" />
                    <Shimmer className="h-2.5 w-24" />
                  </div>
                </div>
                <Shimmer className="h-6 w-12" />
              </WhiteCard>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Analytics Hub layout
  if (resolved === "analytics") {
    return (
      <div className={cn("min-h-[100dvh] w-full pb-28 lg:pb-12", bg)} aria-busy="true" aria-label="Loading analytics">
        <div className="mx-auto w-full max-w-[1040px] px-5 sm:px-8 pt-4 flex flex-col gap-6">
          <div className="h-10 w-44 rounded-full bg-surface/85 animate-pulse" />
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2.5">
              <Shimmer className="h-12 w-64 rounded-[14px]" />
              <Shimmer className="h-4 w-40" />
            </div>
            <div className="h-11 w-full lg:w-[280px] rounded-full bg-surface/85 animate-pulse" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <WhiteCard key={i} className="h-26 flex flex-col justify-between">
                <Shimmer className="h-3 w-16" />
                <Shimmer className="h-9 w-16 rounded-[10px]" />
              </WhiteCard>
            ))}
          </div>
          <WhiteCard className="h-64" />
        </div>
      </div>
    );
  }

  // Profile layout
  if (resolved === "profile") {
    return (
      <div className={cn("min-h-[100dvh] w-full pb-28 lg:pb-12", bg)} aria-busy="true" aria-label="Loading profile">
        <div className="mx-auto w-full max-w-[1040px] px-5 sm:px-8 pt-4 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div className="h-10 w-40 rounded-full bg-surface/85 animate-pulse" />
            <div className="flex gap-2">
              <div className="h-10 w-24 rounded-full bg-surface/85 animate-pulse" />
              <div className="h-10 w-20 rounded-full bg-surface/85 animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <div className="size-15 rounded-full bg-[#1B1917]/20 animate-pulse shrink-0" />
            <div className="space-y-2">
              <Shimmer className="h-10 w-48 rounded-[12px]" />
              <Shimmer className="h-3.5 w-36" />
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <WhiteCard key={i} className="h-26 flex flex-col justify-between">
                <Shimmer className="h-3 w-20" />
                <Shimmer className="h-9 w-14 rounded-[10px]" />
              </WhiteCard>
            ))}
          </div>
          <WhiteCard className="h-72" />
        </div>
      </div>
    );
  }

  // Settings layout
  if (resolved === "settings") {
    return (
      <div className={cn("min-h-[100dvh] w-full pb-28 lg:pb-12", bg)} aria-busy="true" aria-label="Loading settings">
        <div className="mx-auto w-full max-w-[960px] px-5 sm:px-8 pt-4 flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-surface/85 animate-pulse" />
            <Shimmer className="h-11 w-40 rounded-[12px]" />
          </div>
          <div className="h-11 w-full sm:w-[360px] rounded-full bg-surface/85 animate-pulse" />
          <WhiteCard className="h-72 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="h-11 rounded-[14px] bg-[#1B1917]/8 animate-pulse" />
              <div className="h-11 rounded-[14px] bg-[#1B1917]/8 animate-pulse" />
              <div className="h-11 rounded-[14px] bg-[#1B1917]/8 animate-pulse" />
            </div>
            <div className="h-11 rounded-full bg-[#1B1917]/8 animate-pulse" />
            <div className="h-11 rounded-full bg-[#1B1917]/8 animate-pulse w-2/3" />
          </WhiteCard>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <WhiteCard className="h-20" />
            <WhiteCard className="h-20" />
          </div>
        </div>
      </div>
    );
  }

  // Kanban layout
  if (resolved === "kanban") {
    return (
      <div className={cn("min-h-[100dvh] w-full pb-28 lg:pb-12", bg)} aria-busy="true" aria-label="Loading kanban">
        <div className="mx-auto w-full max-w-[960px] px-5 sm:px-8 pt-4 space-y-6">
          <div className="size-11 rounded-full bg-surface/85 animate-pulse" />
          <div className="space-y-2.5">
            <Shimmer className="h-12 w-40 rounded-[14px]" />
            <Shimmer className="h-7 w-36" />
          </div>
          <div className="h-10 border-b border-[#1B1917]/15" />
          <WhiteCard className="h-20" />
          <div className="grid grid-cols-2 gap-3.5">
            <WhiteCard className="h-26" />
            <WhiteCard className="h-26" />
          </div>
          <div className="hidden lg:grid grid-cols-3 gap-3.5">
            <WhiteCard className="h-56" />
            <WhiteCard className="h-56" />
            <WhiteCard className="h-56" />
          </div>
        </div>
      </div>
    );
  }

  // Sub-pages default (goals-gold / goals-sky / goals-lavender / goals-butter / goals-mint)
  return (
    <div className={cn("min-h-[100dvh] w-full pb-28 lg:pb-12", bg)} aria-busy="true" aria-label="Loading">
      <div className="mx-auto w-full max-w-[760px] px-5 sm:px-8 pt-4 space-y-6">
        <div className="flex items-center justify-between">
          <div className="size-11 rounded-full bg-surface/85 animate-pulse" />
          <div className="size-11 rounded-full bg-surface/85 animate-pulse" />
        </div>
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2.5">
            <Shimmer className="h-12 w-44 rounded-[14px]" />
            <Shimmer className="h-7 w-32" />
          </div>
          <div className="size-18 rounded-[22px] bg-surface/75 animate-pulse shrink-0" />
        </div>
        <div className="h-10 border-b border-[#1B1917]/15" />
        <WhiteCard className="h-20" />
        <div className="grid grid-cols-2 gap-3.5">
          <WhiteCard className="h-26" />
          <WhiteCard className="h-26" />
        </div>
        <WhiteCard className="h-36" />
      </div>
    </div>
  );
}

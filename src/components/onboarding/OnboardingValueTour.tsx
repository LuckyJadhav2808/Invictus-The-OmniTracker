"use client";

import { useState, type KeyboardEvent } from "react";
import {
  ArrowRight,
  Check,
  Flame,
  Lock,
  ShieldCheck,
  Sparkles,
  WifiOff,
  Zap,
} from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import { PASTEL_BG_CLASSES, type PastelTone } from "@/components/design";
import { StrobiCompanion } from "@/components/mascot/StrobiCompanion";
import { useMascotStore } from "@/store/mascot-store";
import { APP_VERSION_CONFIG } from "@/config/version";

interface OnboardingValueTourProps {
  onStartSetup: () => void;
  onSkipToLogin: () => void;
}

interface TourStep {
  id: "today" | "habits" | "tasks" | "money";
  tone: PastelTone;
  counter: string;
  eyebrow: string;
  pillLabel: string;
  dotClass: string;
  title: string;
  laptopBody: string;
  mobileBody: string;
  note: string;
  topDot: string;
  topText: string;
  bottomDot: string;
  bottomText: string;
  gear: "none" | "fitness" | "tasks" | "money";
  nextLabel: string;
}

const APP_MAJOR_MINOR = `v${APP_VERSION_CONFIG.version.split(".").slice(0, 2).join(".")}`;

const STEPS: TourStep[] = [
  {
    id: "today",
    tone: "gold",
    counter: "01 / 04",
    eyebrow: "OVERVIEW",
    pillLabel: "01 · Today",
    dotClass: "bg-[var(--pastel-gold)]",
    title: "Your day, in one calm rhythm.",
    laptopBody:
      "Track atomic habits, clear daily tasks, and pace your spending without the visual noise. Everything lives on your device first.",
    mobileBody:
      "Track atomic habits, clear daily tasks, and pace your spending without the noise.",
    note: "Strobi guides your first habit & budget, then steps back.",
    topDot: "bg-[var(--pastel-mint)]",
    topText: "Safe ₹889/d",
    bottomDot: "bg-[var(--pastel-sky)]",
    bottomText: "7d Streak",
    gear: "none",
    nextLabel: "Next",
  },
  {
    id: "habits",
    tone: "sky",
    counter: "02 / 04",
    eyebrow: "HABITS & HEALTH",
    pillLabel: "02 · Habits",
    dotClass: "bg-[var(--pastel-sky)]",
    title: "Build streaks that forgive.",
    laptopBody:
      "Pick from 50+ Vault routines, log workouts and water, and protect your momentum with built-in streak savers.",
    mobileBody:
      "Pick from 50+ Vault routines, log workouts & water, and protect momentum with streak savers.",
    note: "Earn XP as you complete habits — no guilt if you miss a day.",
    topDot: "bg-[var(--pastel-gold)]",
    topText: "LVL 1 · +25 XP",
    bottomDot: "bg-[var(--pastel-sky)]",
    bottomText: "1/2 savers ready",
    gear: "fitness",
    nextLabel: "Next",
  },
  {
    id: "tasks",
    tone: "coral",
    counter: "03 / 04",
    eyebrow: "TASKS & PROJECTS",
    pillLabel: "03 · Tasks",
    dotClass: "bg-[var(--pastel-coral)]",
    title: "Capture fast. Prioritize P1.",
    laptopBody:
      "Drop tasks into the rapid dock, switch to Kanban or Eisenhower Matrix anytime, and keep your queue clear.",
    mobileBody:
      "Drop tasks in the rapid dock, switch to Kanban or Matrix anytime, and keep your queue clear.",
    note: "Keyboard-first capture with ⌘K from any space.",
    topDot: "bg-[var(--pastel-coral)]",
    topText: "P1 Urgent · 2",
    bottomDot: "bg-[var(--pastel-gold)]",
    bottomText: "Kanban & Matrix",
    gear: "tasks",
    nextLabel: "Next",
  },
  {
    id: "money",
    tone: "mint",
    counter: "04 / 04",
    eyebrow: "MONEY & PRIVACY",
    pillLabel: "04 · Money",
    dotClass: "bg-[var(--pastel-mint)]",
    title: "Know your safe daily pace.",
    laptopBody:
      "See what is truly guilt-free to spend today across UPI accounts, envelopes, and recurring bills — all stored in your encrypted offline vault.",
    mobileBody:
      "See what is truly guilt-free to spend today across UPI, envelopes, and recurring bills — offline-first and private.",
    note: "AES-GCM encrypted vault. Zero ads, zero cloud tracking.",
    topDot: "bg-[var(--pastel-mint)]",
    topText: "Safe ₹889/d",
    bottomDot: "bg-[var(--pastel-lavender)]",
    bottomText: "AES-GCM Vault",
    gear: "money",
    nextLabel: "Get started",
  },
];

function SlidePreviewCards({ stepId }: { stepId: TourStep["id"] }) {
  if (stepId === "habits") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-[520px]">
        <div className="rounded-[24px] bg-white dark:bg-[#1B1A18] p-4 space-y-2.5 text-left">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
              <Flame className="size-3.5 text-[#D99B26]" />
              <span>Daily rhythm</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--pastel-gold)]/30 font-mono text-[11px] font-medium text-[#1B1917] dark:text-[#F4EFE6]">
              12d
            </span>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-2.5 rounded-[14px] bg-[#FAF7F2] dark:bg-[#262422]">
              <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1B1917] dark:text-[#F4EFE6]">
                <span className="size-5 rounded-full bg-[var(--pastel-mint)] text-[#141210] inline-flex items-center justify-center">
                  <Check className="size-3 stroke-[3]" />
                </span>
                Drink 2.5L Water
              </span>
              <span className="font-mono text-[11px] text-[#57524C] dark:text-[#B3ACA2]">
                +25 XP
              </span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-[14px] bg-[#FAF7F2] dark:bg-[#262422]">
              <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1B1917] dark:text-[#F4EFE6]">
                <span className="size-5 rounded-full bg-white dark:bg-[#1B1A18] border border-[#DDD7CE] dark:border-white/15 inline-flex items-center justify-center" />
                45m Deep Focus
              </span>
              <span className="font-mono text-[11px] text-[#57524C] dark:text-[#B3ACA2]">
                +50 XP
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-[24px] bg-white dark:bg-[#1B1A18] p-4 flex flex-col justify-between gap-3 text-left sm:rotate-2">
          <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
            <ShieldCheck className="size-4 text-[#2F855A]" />
            <span>Streak savers</span>
          </div>
          <div>
            <p className="font-heading text-[36px] text-[#1B1917] dark:text-[#F4EFE6] leading-none tabular-nums">
              1 / 2
            </p>
            <p className="text-[12.5px] text-[#57524C] dark:text-[#B3ACA2] mt-1">
              Freeze shields ready for busy days.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#57524C] dark:text-[#B3ACA2]">
            <Sparkles className="size-3" />
            <span>50+ Vault presets included</span>
          </div>
        </div>
      </div>
    );
  }

  if (stepId === "tasks") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-[520px]">
        <div className="rounded-[24px] bg-white dark:bg-[#1B1A18] p-4 space-y-2.5 text-left sm:-rotate-1">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
              Priority Queue
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--pastel-coral)] text-[#141210] font-mono text-[10px] font-semibold">
              P1
            </span>
          </div>
          <div className="space-y-2">
            <div className="p-2.5 rounded-[14px] bg-[#FAF7F2] dark:bg-[#262422] flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#1B1917] dark:text-[#F4EFE6] truncate">
                Ship landing page copy
              </span>
              <span className="font-mono text-[11px] text-[#57524C] dark:text-[#B3ACA2] shrink-0">
                Today
              </span>
            </div>
            <div className="p-2.5 rounded-[14px] bg-[#FAF7F2] dark:bg-[#262422] flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#1B1917] dark:text-[#F4EFE6] truncate">
                Review sprint notes
              </span>
              <span className="font-mono text-[11px] text-[#57524C] dark:text-[#B3ACA2] shrink-0">
                P2
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-[24px] bg-white dark:bg-[#1B1A18] p-4 flex flex-col justify-between gap-3 text-left sm:rotate-2">
          <span className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
            Flexible views
          </span>
          <div className="grid grid-cols-2 gap-2">
            {["List", "Kanban", "Matrix", "Projects"].map((view) => (
              <div
                key={view}
                className="px-3 py-2 rounded-[12px] bg-[#FAF7F2] dark:bg-[#262422] text-[12px] font-semibold text-[#1B1917] dark:text-[#F4EFE6] text-center"
              >
                {view}
              </div>
            ))}
          </div>
          <span className="font-mono text-[11px] text-[#57524C] dark:text-[#B3ACA2]">
            ⌘K command palette anywhere
          </span>
        </div>
      </div>
    );
  }

  if (stepId === "money") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-[520px]">
        <div className="rounded-[24px] bg-white dark:bg-[#1B1A18] p-4 space-y-2.5 text-left">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
              Safe daily pace
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--pastel-mint)] text-[#141210] font-mono text-[10px] font-semibold">
              ON TRACK
            </span>
          </div>
          <p className="font-heading text-[36px] text-[#1B1917] dark:text-[#F4EFE6] leading-none tabular-nums">
            ₹889
          </p>
          <div className="space-y-1.5 text-[12.5px]">
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[12px] bg-[#FAF7F2] dark:bg-[#262422]">
              <span className="text-[#1B1917] dark:text-[#F4EFE6] font-medium">
                Blue Tokai Coffee
              </span>
              <span className="font-mono text-[#B45353] dark:text-[#F2A79A]">
                -₹280
              </span>
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[12px] bg-[#FAF7F2] dark:bg-[#262422]">
              <span className="text-[#1B1917] dark:text-[#F4EFE6] font-medium">
                Metro Smart Card
              </span>
              <span className="font-mono text-[#B45353] dark:text-[#F2A79A]">
                -₹60
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-[24px] bg-white dark:bg-[#1B1A18] p-4 flex flex-col justify-between gap-3 text-left sm:rotate-2">
          <div className="flex items-center gap-2.5">
            <span className="size-10 rounded-[14px] bg-[var(--pastel-lavender)] text-[#141210] inline-flex items-center justify-center shrink-0">
              <Lock className="size-4.5" />
            </span>
            <div>
              <p className="text-[13.5px] font-bold text-[#1B1917] dark:text-[#F4EFE6]">
                Local Encrypted Vault
              </p>
              <p className="text-[11.5px] text-[#57524C] dark:text-[#B3ACA2]">
                AES-GCM in IndexedDB
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-[10.5px] text-[#57524C] dark:text-[#B3ACA2]">
            <div className="p-2 rounded-[12px] bg-[#FAF7F2] dark:bg-[#262422] flex flex-col items-center gap-1">
              <WifiOff className="size-3.5 text-[#1B1917] dark:text-[#F4EFE6]" />
              <span>Offline</span>
            </div>
            <div className="p-2 rounded-[12px] bg-[#FAF7F2] dark:bg-[#262422] flex flex-col items-center gap-1">
              <ShieldCheck className="size-3.5 text-[#2F855A]" />
              <span>No ads</span>
            </div>
            <div className="p-2 rounded-[12px] bg-[#FAF7F2] dark:bg-[#262422] flex flex-col items-center gap-1">
              <Zap className="size-3.5 text-[#D99B26]" />
              <span>Instant</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default: Today 3-up preview
  return (
    <div className="grid grid-cols-3 gap-3 sm:gap-4 w-full max-w-[580px]">
      <div className="rounded-[24px] bg-white dark:bg-[#1B1A18] p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 sm:-rotate-2 text-left">
        <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
          <span className="size-2 rounded-full bg-[var(--pastel-mint)] shrink-0" />
          <span>Safe today</span>
        </span>
        <p className="font-heading text-[28px] sm:text-[36px] text-[#1B1917] dark:text-[#F4EFE6] tabular-nums leading-none">
          ₹889
        </p>
        <div className="w-full h-1.5 rounded-full bg-[#EFECE6] dark:bg-white/10 overflow-hidden">
          <div className="h-full w-3/4 rounded-full bg-[var(--pastel-mint)]" />
        </div>
      </div>

      <div className="rounded-[24px] bg-white dark:bg-[#1B1A18] p-3.5 sm:p-4 flex flex-col justify-between gap-2 text-left">
        <span className="text-[11px] sm:text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
          Streak
        </span>
        <p className="font-heading text-[28px] sm:text-[36px] text-[#1B1917] dark:text-[#F4EFE6] tabular-nums leading-none">
          7d
        </p>
        <span className="text-[11.5px] sm:text-[12.5px] text-[#57524C] dark:text-[#B3ACA2]">
          1/2 savers
        </span>
      </div>

      <div className="rounded-[24px] bg-white dark:bg-[#1B1A18] p-3.5 sm:p-4 flex flex-col justify-between gap-2 sm:rotate-2 text-left">
        <span className="text-[11px] sm:text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
          Tasks
        </span>
        <p className="font-heading text-[28px] sm:text-[36px] text-[#1B1917] dark:text-[#F4EFE6] tabular-nums leading-none">
          3/3
        </p>
        <span className="text-[11.5px] sm:text-[12.5px] text-[#57524C] dark:text-[#B3ACA2]">
          All clear
        </span>
      </div>
    </div>
  );
}

export function OnboardingValueTour({
  onStartSetup,
  onSkipToLogin,
}: OnboardingValueTourProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const storeColor = useMascotStore((s) => s.colorTheme);
  const storeExpr = useMascotStore((s) => s.expression);
  const step = STEPS[currentSlide];

  const goToStep = (index: number) => {
    soundFX.playPop();
    setCurrentSlide(Math.max(0, Math.min(STEPS.length - 1, index)));
  };

  const handleNext = () => {
    soundFX.playPop();
    if (currentSlide < STEPS.length - 1) {
      setCurrentSlide((prev) => prev + 1);
    } else {
      onStartSetup();
    }
  };

  const handleBack = () => {
    soundFX.playPop();
    if (currentSlide > 0) {
      setCurrentSlide((prev) => prev - 1);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      if (currentSlide < STEPS.length - 1) goToStep(currentSlide + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (currentSlide > 0) goToStep(currentSlide - 1);
    }
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={cn(
        "min-h-[100dvh] w-full transition-colors duration-200 select-none flex flex-col lg:flex-row lg:p-6 lg:gap-6 outline-none",
        PASTEL_BG_CLASSES[step.tone]
      )}
    >
      {/* ==================== MOBILE LAYOUT ==================== */}
      <div className="flex lg:hidden flex-col justify-between min-h-[100dvh] w-full max-w-[430px] mx-auto px-5 pt-5 pb-8">
        <header className="flex items-center justify-between gap-3">
          <span className="px-3 py-1.5 rounded-full bg-white text-[#141210] font-mono text-[12px] font-medium tabular-nums">
            {step.counter}
          </span>
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              onSkipToLogin();
            }}
            className="px-3.5 py-1.5 rounded-full bg-white text-[12px] font-medium text-[#57524C] hover:text-[#141210] transition-transform duration-150 active:scale-95 cursor-pointer"
          >
            Skip to Sign in
          </button>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center gap-5 py-4 text-center">
          {/* Companion Sticker & Floating Pills */}
          <div className="relative w-full max-w-[300px] flex flex-col items-center justify-center py-2">
            <div className="self-end -mb-3 mr-2 rotate-3 px-3 py-1.5 rounded-full bg-white flex items-center gap-1.5 z-10">
              <span className={cn("size-2 rounded-full shrink-0", step.topDot)} />
              <span className="font-mono text-[11.5px] font-medium text-[#141210] tabular-nums">
                {step.topText}
              </span>
            </div>

            <div className="relative z-0">
              <StrobiCompanion
                size={104}
                gear={step.gear}
                showGear={step.gear !== "none"}
                showAura={false}
                colorTheme={storeColor}
                expression={storeExpr}
                interactive={false}
              />
            </div>

            <div className="self-start -mt-3 ml-2 -rotate-3 px-3 py-1.5 rounded-full bg-white flex items-center gap-1.5 z-10">
              <span className={cn("size-2 rounded-full shrink-0", step.bottomDot)} />
              <span className="font-mono text-[11.5px] font-medium text-[#141210] tabular-nums">
                {step.bottomText}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2.5 px-2">
            <span className="px-3 py-1 rounded-full bg-white font-mono text-[11.5px] font-medium text-[#141210]">
              {step.id === "today" ? `INVICTUS · ${APP_MAJOR_MINOR}` : step.eyebrow}
            </span>
            <h1 className="font-heading text-[34px] leading-[1.04] tracking-[-0.02em] text-[#141210] text-balance max-w-[310px]">
              {step.title}
            </h1>
            <p className="text-[14.5px] leading-[1.45] text-[#141210]/80 text-pretty max-w-[310px]">
              {step.mobileBody}
            </p>
          </div>

          {/* Live Per-Slide Sample Preview on Mobile */}
          <div className="w-full pt-1">
            <SlidePreviewCards stepId={step.id} />
            <p className="font-mono text-[10.5px] text-[#141210]/60 mt-2">
              Sample preview
            </p>
          </div>
        </main>

        <footer className="flex flex-col gap-3.5 pt-2">
          <div
            className="flex items-center justify-center gap-2"
            role="tablist"
            aria-label="Onboarding steps"
          >
            {STEPS.map((s, idx) => (
              <button
                key={s.counter}
                type="button"
                role="tab"
                aria-selected={idx === currentSlide}
                aria-label={`Step ${idx + 1}: ${s.eyebrow}`}
                onClick={() => goToStep(idx)}
                className={cn(
                  "h-2 rounded-full transition-all duration-200 cursor-pointer",
                  idx === currentSlide ? "w-7 bg-[#141210]" : "w-2 bg-white"
                )}
              />
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            {currentSlide > 0 && (
              <button
                type="button"
                onClick={handleBack}
                className="h-14 px-5 rounded-full bg-white text-[#141210] text-[14px] font-semibold transition-transform active:scale-95 cursor-pointer"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="flex-1 h-14 rounded-full bg-[#141210] text-[#FAF7F2] text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
            >
              <span>{step.nextLabel}</span>
              <ArrowRight className="size-4.5 stroke-[2.2]" />
            </button>
          </div>
        </footer>
      </div>

      {/* ==================== LAPTOP LAYOUT ==================== */}
      <div className="hidden lg:flex w-full flex-1 gap-6 items-stretch">
        <aside className="w-[440px] shrink-0 rounded-[24px] bg-[#FAF7F2] dark:bg-[#1B1A18] p-8 flex flex-col justify-between gap-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="size-9 rounded-full bg-white dark:bg-[#262422] flex items-center justify-center shrink-0">
                <StrobiCompanion
                  size={26}
                  gear="none"
                  showGear={false}
                  showAura={false}
                  variant="minimal"
                  colorTheme={storeColor}
                  expression={storeExpr}
                  interactive={false}
                />
              </span>
              <span className="font-heading text-[22px] tracking-tight text-[#1B1917] dark:text-[#F4EFE6]">
                INVICTUS
              </span>
              <span className="font-mono text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
                {APP_MAJOR_MINOR}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                onSkipToLogin();
              }}
              className="px-3.5 py-1.5 rounded-full bg-[#EFECE6] dark:bg-[#262422] text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6] transition-transform active:scale-95 cursor-pointer"
            >
              Skip to Sign in
            </button>
          </div>

          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 rounded-full bg-white dark:bg-[#262422] font-mono text-[12px] font-medium text-[#1B1917] dark:text-[#F4EFE6] tabular-nums">
                {step.counter}
              </span>
              <span className="font-mono text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
                {step.eyebrow}
              </span>
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="font-heading text-[48px] leading-[1.06] tracking-[-0.015em] text-[#1B1917] dark:text-[#F4EFE6] text-balance">
                {step.title}
              </h1>
              <p className="text-[15px] leading-[1.5] text-[#57524C] dark:text-[#B3ACA2] text-pretty max-w-prose">
                {step.laptopBody}
              </p>
            </div>

            <div
              className="grid grid-cols-2 gap-2"
              role="tablist"
              aria-label="Onboarding pillars"
            >
              {STEPS.map((s, idx) => {
                const isActive = idx === currentSlide;
                return (
                  <button
                    key={s.pillLabel}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => goToStep(idx)}
                    className={cn(
                      "px-3.5 py-2.5 rounded-[16px] text-left flex items-center gap-2 text-[12.5px] font-medium transition-all active:scale-95 cursor-pointer",
                      isActive
                        ? "bg-white dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] font-semibold"
                        : "bg-[#EFECE6] dark:bg-white/5 text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6]"
                    )}
                  >
                    <span className={cn("size-2 rounded-full shrink-0", s.dotClass)} />
                    <span>{s.pillLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 pt-2">
              {currentSlide > 0 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="h-12 px-5 rounded-full bg-white dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] text-[14px] font-semibold transition-transform active:scale-95 cursor-pointer"
                >
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={handleNext}
                className="flex-1 h-12 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <span>{step.nextLabel}</span>
                <ArrowRight className="size-4.5 stroke-[2.2]" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-4 border-t border-[#ECE7DF] dark:border-white/10 font-mono text-[12px] text-[#57524C] dark:text-[#B3ACA2]">
            <span className="inline-flex items-center gap-1.5">
              <Zap className="size-3.5" />
              <span>Offline-first</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="size-3.5" />
              <span>Zero telemetry</span>
            </span>
            <span>&lt; 60s setup</span>
          </div>
        </aside>

        <main className="flex-1 flex flex-col items-center justify-center p-10 gap-8 relative">
          <div className="w-full max-w-[580px] flex flex-col items-center gap-8">
            <div className="flex flex-col items-center gap-3">
              <div className="rotate-3">
                <StrobiCompanion
                  size={120}
                  gear={step.gear}
                  showGear={step.gear !== "none"}
                  showAura={false}
                  colorTheme={storeColor}
                  expression={storeExpr}
                  interactive={false}
                />
              </div>
              <span className="px-4 py-1.5 rounded-full bg-white text-[13px] font-medium text-[#141210]">
                {step.note}
              </span>
            </div>

            <div className="flex flex-col items-center gap-2.5 w-full">
              <SlidePreviewCards stepId={step.id} />
              <span className="font-mono text-[11px] text-[#141210]/60">
                Sample workspace preview · Use ← → keys to switch
              </span>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

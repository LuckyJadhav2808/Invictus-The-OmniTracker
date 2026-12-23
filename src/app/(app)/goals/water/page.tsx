"use client";

import { useState, useMemo, Suspense } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  ChevronLeft,
  MoreHorizontal,
  Plus,
  Minus,
  RotateCcw,
  Check,
  Target,
} from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import { useWaterLog, useLogWater, useSetWater } from "@/lib/queries/goals";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

const VESSELS = [
  { id: "cup", name: "Cup", sub: "Coffee or tea", ml: 150 },
  { id: "glass", name: "Glass", sub: "Standard glass", ml: 250 },
  { id: "shaker", name: "Shaker", sub: "Large tumbler", ml: 500 },
  { id: "bottle", name: "Bottle", sub: "Hydro flask", ml: 750 },
] as const;

const GOAL_PRESETS = [1500, 2000, 2500, 3000, 3500];

function VesselIcon({ id }: { id: (typeof VESSELS)[number]["id"] }) {
  if (id === "cup") {
    return (
      <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path d="M9 13H27V24C27 28.4 23.4 32 19 32H17C12.6 32 9 28.4 9 24V13Z" fill="#67C7E4" stroke="#1E7B9C" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M27 16H30C32.2 16 34 17.8 34 20C34 22.2 32.2 24 30 24H27" stroke="#1E7B9C" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M13 18C13 18 14.5 23 15 26" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  if (id === "glass") {
    return (
      <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path d="M10 8H30L27.5 32C27.3 33.1 26.4 34 25.2 34H14.8C13.6 34 12.7 33.1 12.5 32L10 8Z" fill="#E3F5FC" stroke="#1E7B9C" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M11.6 18H28.4L27.1 31.4C27 32.2 26.3 32.8 25.5 32.8H14.5C13.7 32.8 13 32.2 12.9 31.4L11.6 18Z" fill="#67C7E4" />
        <path d="M14.5 21.5L15.4 29" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
      </svg>
    );
  }
  if (id === "shaker") {
    return (
      <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="12" y="7" width="16" height="5" rx="2" fill="#1B1917" />
        <path d="M11 12H29L27.2 32.2C27.1 33.2 26.2 34 25.2 34H14.8C13.8 34 12.9 33.2 12.8 32.2L11 12Z" fill="#E3F5FC" stroke="#1E7B9C" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M12 20H28L26.8 31.5C26.7 32.2 26.1 32.8 25.3 32.8H14.7C13.9 32.8 13.3 32.2 13.2 31.5L12 20Z" fill="#3FAED1" />
        <path d="M15 23L15.8 29.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
      </svg>
    );
  }
  return (
    <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="15" y="5" width="10" height="4.5" rx="1.8" fill="#1B1917" />
      <path d="M16 9.5H24L27.5 14V31.5C27.5 33.4 25.9 35 24 35H16C14.1 35 12.5 33.4 12.5 31.5V14L16 9.5Z" fill="#67C7E4" stroke="#1E7B9C" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12.5 22H27.5" stroke="#1E7B9C" strokeWidth="1.8" opacity="0.45" />
      <path d="M16 17V29" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
}

function WaterPageContent() {
  const router = useRouter();
  const today = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
  const { data: waterLog } = useWaterLog(today);
  const logWaterMutation = useLogWater();
  const setWaterMutation = useSetWater();

  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [customMl, setCustomMl] = useState("");
  const [goalInput, setGoalInput] = useState("");

  const rawAmount = Number(waterLog?.amount);
  const amount = Number.isFinite(rawAmount) ? rawAmount : 0;
  const rawTarget = Number((waterLog as { waterGoal?: number } | undefined)?.waterGoal);
  const target = Number.isFinite(rawTarget) && rawTarget > 0 ? rawTarget : 2000;
  const pct = target > 0 ? Math.round((amount / target) * 100) : 0;
  const fillPct = Math.min(100, Math.max(0, pct));
  const remaining = Math.max(0, target - amount);
  const glasses = Math.round((amount / 250) * 10) / 10;

  const handleAdd = async (delta: number) => {
    soundFX.playSplash();
    soundFX.vibrate(15);
    const next = Math.max(0, amount + delta);
    try {
      await logWaterMutation.mutateAsync({ date: today, amount: delta });
      if (next >= target && amount < target) {
        soundFX.playCompleteChime();
        strobiToast.habits(`Daily goal hit (${target.toLocaleString()} ml)!`);
      } else if (delta > 0) {
        strobiToast.habits(`+${delta} ml logged`);
      }
    } catch {
      strobiToast.error("Couldn't log water. Try again.");
    }
  };

  const handleSetGoal = async (newGoal: number) => {
    if (!Number.isFinite(newGoal) || newGoal < 250 || newGoal > 10000) {
      strobiToast.error("Enter a goal between 250 and 10,000 ml");
      return;
    }
    soundFX.playPop();
    try {
      await setWaterMutation.mutateAsync({ date: today, amount, waterGoal: newGoal });
      setGoalInput("");
      setIsOptionsOpen(false);
      strobiToast.habits(`Daily water goal set to ${newGoal.toLocaleString()} ml`);
    } catch {
      strobiToast.error("Failed to update water goal");
    }
  };

  const handleReset = async () => {
    soundFX.playPop();
    try {
      await setWaterMutation.mutateAsync({ date: today, amount: 0, waterGoal: target });
      setIsOptionsOpen(false);
      strobiToast.habits("Today's water reset to 0 ml");
    } catch {
      strobiToast.error("Failed to reset water");
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(customMl, 10);
    if (!Number.isFinite(val) || val === 0) return;
    setCustomMl("");
    handleAdd(val);
  };

  // Liquid Y position inside the SVG jar (empty = 128, full = 32)
  const liquidTop = 128 - (fillPct / 100) * 94;

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-sky)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[680px] px-5 pt-4 space-y-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.back();
            }}
            aria-label="Go back"
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setGoalInput(String(target));
              setIsOptionsOpen(true);
            }}
            aria-label="Water options"
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <MoreHorizontal className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>
        </header>

        {/* Hero Heading + Die-Cut Droplet Sticker */}
        <section className="flex items-start justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <h1 className="font-heading text-[56px] sm:text-[64px] leading-[0.95] tracking-[-0.02em] text-[#1B1917]">
              Water
            </h1>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setGoalInput(String(target));
                setIsOptionsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] cursor-pointer"
            >
              <Target className="size-3.5 stroke-[2.2]" />
              <span>Goal: {target.toLocaleString()} ml</span>
            </button>
            <p className="text-[13.5px] font-medium text-[#1B1917]/75">
              {pct >= 100
                ? "Daily goal reached — nice work"
                : `${remaining.toLocaleString()} ml left today`}
            </p>
          </div>

          {/* Die-Cut Water Droplet Sticker */}
          <div className="rotate-[-6deg] shrink-0 select-none" aria-hidden="true">
            <svg
              width="88"
              height="88"
              viewBox="0 0 96 96"
              fill="none"
              className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]"
            >
              <defs>
                <linearGradient id="dropGrad" x1="28" y1="16" x2="68" y2="82" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#8CE2FF" />
                  <stop offset="55%" stopColor="#35B2E6" />
                  <stop offset="100%" stopColor="#1B8BC2" />
                </linearGradient>
                <path
                  id="dropSilhouette"
                  d="M48 12C48 12 22 42.5 22 59C22 73.4 33.6 85 48 85C62.4 85 74 73.4 74 59C74 42.5 48 12 48 12Z"
                />
              </defs>
              <use
                href="#dropSilhouette"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="12"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <use
                href="#dropSilhouette"
                fill="url(#dropGrad)"
                stroke="#16709C"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M34.5 55.5C34.5 47.5 41 37.5 44.5 32"
                stroke="#FFFFFF"
                strokeWidth="4.2"
                strokeLinecap="round"
                opacity="0.72"
              />
              <circle cx="36" cy="65" r="3.2" fill="#FFFFFF" opacity="0.6" />
              {/* Cute calm eyes & smile */}
              <circle cx="42" cy="59" r="2.2" fill="#134E6F" />
              <circle cx="54" cy="59" r="2.2" fill="#134E6F" />
              <path d="M44.5 64.5C46.3 66.3 49.7 66.3 51.5 64.5" stroke="#134E6F" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
        </section>

        {/* Hero Hydration Jar + Stat Pair */}
        <section className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-3.5 items-stretch">
          <div className="rounded-[26px] bg-white p-5 flex items-center justify-center relative overflow-hidden min-h-[180px]">
            <svg width="116" height="148" viewBox="0 0 116 148" fill="none" aria-label={`Water jar ${fillPct}% full`}>
              <defs>
                <clipPath id="jarClip">
                  <rect x="20" y="30" width="76" height="104" rx="22" />
                </clipPath>
                <linearGradient id="jarWaterGrad" x1="58" y1="30" x2="58" y2="134" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#7AD6F2" />
                  <stop offset="100%" stopColor="#2DA3D4" />
                </linearGradient>
              </defs>
              {/* Jar lid */}
              <rect x="34" y="10" width="48" height="14" rx="5" fill="#7D6242" />
              <rect x="38" y="13" width="40" height="4" rx="2" fill="#9E7E57" opacity="0.65" />
              {/* Jar glass body */}
              <rect x="18" y="28" width="80" height="108" rx="24" fill="#F2F9FC" stroke="#1B1917" strokeOpacity="0.16" strokeWidth="3" />
              {/* Dynamic liquid fill */}
              <g clipPath="url(#jarClip)">
                <path
                  d={`M16 ${liquidTop} Q38 ${liquidTop - 6} 58 ${liquidTop} T100 ${liquidTop} V140 H16 Z`}
                  fill="url(#jarWaterGrad)"
                  className="transition-all duration-300 ease-out"
                />
                {fillPct > 8 && (
                  <path
                    d={`M16 ${liquidTop + 1} Q38 ${liquidTop - 5} 58 ${liquidTop + 1} T100 ${liquidTop + 1}`}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                    opacity="0.65"
                    className="transition-all duration-300 ease-out"
                  />
                )}
              </g>
              {/* Glass reflection */}
              <path d="M31 46V112" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
              {/* Percentage label inside floating white pill for crisp legibility over the wave */}
              <rect x="28" y="64" width="60" height="32" rx="16" fill="#FFFFFF" fillOpacity="0.94" />
              <text
                x="58"
                y="86"
                textAnchor="middle"
                className="font-heading text-[20px] fill-[#1B1917]"
              >
                {pct}%
              </text>
            </svg>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-1 gap-3.5">
            <div className="rounded-[24px] bg-white p-5 flex flex-col justify-center">
              <div className="font-heading text-[36px] sm:text-[42px] leading-none tabular-nums text-[#1B1917]">
                {amount.toLocaleString()}
                <span className="font-sans text-[15px] font-semibold text-[#57524C] ml-1.5">ml</span>
              </div>
              <p className="text-[13px] font-medium text-[#57524C] mt-1.5">
                logged today
              </p>
            </div>

            <div className="rounded-[24px] bg-white p-5 flex flex-col justify-center">
              <div className="font-heading text-[36px] sm:text-[42px] leading-none tabular-nums text-[#1B1917]">
                {glasses}
                <span className="font-sans text-[15px] font-semibold text-[#57524C] ml-1.5">glasses</span>
              </div>
              <p className="text-[13px] font-medium text-[#57524C] mt-1.5">
                {Math.max(0, Math.ceil(remaining / 250))} more to hit goal
              </p>
            </div>
          </div>
        </section>

        {/* Quick Add Vessels */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-semibold text-[#1B1917]">Quick add</h2>
            <span className="text-[13px] font-medium text-[#1B1917]/65">tap to log</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {VESSELS.map((v) => (
              <button
                key={v.id}
                type="button"
                disabled={logWaterMutation.isPending}
                onClick={() => handleAdd(v.ml)}
                className="rounded-[24px] bg-white p-4 flex items-center gap-3.5 text-left active:scale-[0.98] transition-transform cursor-pointer shadow-[0_2px_10px_rgba(23,21,19,0.04)]"
              >
                <span className="size-12 rounded-[16px] bg-[#EEF8FC] flex items-center justify-center shrink-0">
                  <VesselIcon id={v.id} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15.5px] font-semibold text-[#1B1917] leading-tight">
                    {v.name}
                  </span>
                  <span className="block font-mono text-[12.5px] font-medium text-[#1E7B9C] mt-0.5 tabular-nums">
                    +{v.ml} ml
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Fine Adjust & Custom Entry */}
        <section className="rounded-[24px] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[15px] font-semibold text-[#1B1917]">Fine adjust</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={amount <= 0 || logWaterMutation.isPending}
                onClick={() => handleAdd(-100)}
                className="h-10 px-3.5 rounded-full bg-[#F2EEE8] text-[#1B1917] text-[13px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer active:scale-95 transition-transform"
              >
                <Minus className="size-3.5 stroke-[2.5]" />
                <span>100</span>
              </button>
              <button
                type="button"
                disabled={logWaterMutation.isPending}
                onClick={() => handleAdd(100)}
                className="h-10 px-3.5 rounded-full bg-[#1B1917] text-white text-[13px] font-semibold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform"
              >
                <Plus className="size-3.5 stroke-[2.5]" />
                <span>100</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleCustomSubmit} className="flex gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={customMl}
              onChange={(e) => setCustomMl(e.target.value)}
              placeholder="Custom amount (ml)"
              className="flex-1 h-11 rounded-full bg-[#F7F4EF] px-4 text-[14.5px] font-medium text-[#1B1917] placeholder:text-[#8E877E] outline-none focus:ring-2 focus:ring-[#1B1917]/20"
            />
            <button
              type="submit"
              disabled={!customMl || logWaterMutation.isPending}
              className="h-11 px-5 rounded-full bg-[#1B1917] text-white text-[14px] font-semibold disabled:opacity-40 cursor-pointer active:scale-95 transition-transform"
            >
              Add
            </button>
          </form>
        </section>
      </div>

      {/* Options Bottom Sheet */}
      <BottomSheet
        open={isOptionsOpen}
        onOpenChange={setIsOptionsOpen}
        title="Water goal & reset"
      >
        <div className="space-y-4 py-1">
          <div className="space-y-2">
            <p className="text-[13px] font-medium text-[#57524C]">Daily target presets</p>
            <div className="flex flex-wrap gap-2">
              {GOAL_PRESETS.map((g) => {
                const active = target === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleSetGoal(g)}
                    className={cn(
                      "px-4 py-2 rounded-full text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors",
                      active
                        ? "bg-[#1B1917] text-white"
                        : "bg-[#F2EEE8] text-[#1B1917] hover:bg-[#E7E1D8]"
                    )}
                  >
                    {active && <Check className="size-3.5 stroke-[2.5]" />}
                    <span>{(g / 1000).toFixed(g % 1000 === 0 ? 0 : 1)}L</span>
                  </button>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSetGoal(parseInt(goalInput, 10));
            }}
            className="flex gap-2"
          >
            <input
              type="number"
              inputMode="numeric"
              min={250}
              max={10000}
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              placeholder="Custom goal (ml)"
              className="flex-1 h-11 rounded-full bg-[#F7F4EF] px-4 text-[14.5px] font-medium text-[#1B1917] outline-none"
            />
            <button
              type="submit"
              className="h-11 px-5 rounded-full bg-[#1B1917] text-white text-[14px] font-semibold cursor-pointer"
            >
              Save
            </button>
          </form>

          <button
            type="button"
            onClick={handleReset}
            className="w-full h-11 rounded-full bg-[#FDECEC] text-[#B42318] text-[14px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="size-4" />
            <span>Reset today to 0 ml</span>
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}

export default function WaterPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-sky)]" />}>
      <WaterPageContent />
    </Suspense>
  );
}

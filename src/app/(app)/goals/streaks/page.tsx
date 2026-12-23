"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ShieldCheck, Flame, Moon, RefreshCw, Sparkles } from "lucide-react";
import { useStreaks, useStreakFreeze } from "@/lib/queries/goals";
import { soundFX } from "@/components/shared/SoundFX";

function StreaksPageContent() {
  const router = useRouter();
  const { data: streaks = {} } = useStreaks();
  const { data: streakFreeze = { tokensAvailable: 2, frozenDates: [] as string[] } } = useStreakFreeze();

  const bestStreak = Object.values(streaks).reduce(
    (max, s) => Math.max(max, s?.currentStreak || 0),
    0
  );

  const rules = [
    {
      icon: Sparkles,
      title: "Automatic protection",
      sub: "If you miss a day, a shield steps in automatically so your streak stays intact.",
    },
    {
      icon: Flame,
      title: "Unbroken momentum",
      sub: "Protected dates bridge right across your active streak counter.",
    },
    {
      icon: Moon,
      title: "Zero-penalty rest days",
      sub: "Scheduled off days never spend a shield or reset your count.",
    },
    {
      icon: RefreshCw,
      title: "Monthly refill",
      sub: "1 free saver refills on the 1st of every month (up to 2 saved).",
    },
  ];

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)] text-[#1B1917] pb-28 lg:pb-12">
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
        </header>

        {/* Hero Heading + Die-Cut Shield Sticker */}
        <section className="flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <h1 className="font-heading text-[56px] sm:text-[64px] leading-[0.95] tracking-[-0.02em] text-[#1B1917]">
              Shields
            </h1>
            <p className="text-[14px] font-medium text-[#1B1917]/75">
              {streakFreeze.tokensAvailable} of 2 streak savers ready
            </p>
          </div>

          <div className="rotate-6 shrink-0 select-none" aria-hidden="true">
            <svg width="88" height="88" viewBox="0 0 96 96" fill="none" className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]">
              <defs>
                <linearGradient id="shieldGrad" x1="22" y1="16" x2="74" y2="80" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#9AF0B5" />
                  <stop offset="100%" stopColor="#26B369" />
                </linearGradient>
                <path
                  id="shieldSilhouette"
                  d="M48 13L76 23.5V46C76 62.5 64.5 75.5 48 82.5C31.5 75.5 20 62.5 20 46V23.5L48 13Z"
                />
              </defs>
              <use href="#shieldSilhouette" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="12" strokeLinejoin="round" />
              <use href="#shieldSilhouette" fill="url(#shieldGrad)" stroke="#167A45" strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M36 47.5L44.5 56L62 37.5" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </section>

        {/* Stat Pair */}
        <section className="grid grid-cols-2 gap-3.5">
          <div className="rounded-[24px] bg-white p-5">
            <div className="font-heading text-[44px] leading-none text-[#1B1917] tabular-nums">
              {bestStreak}d
            </div>
            <p className="text-[13px] font-medium text-[#57524C] mt-1.5">longest active streak</p>
          </div>

          <div className="rounded-[24px] bg-white p-5">
            <div className="font-heading text-[44px] leading-none text-[#1B1917] tabular-nums">
              {streakFreeze.tokensAvailable}/2
            </div>
            <p className="text-[13px] font-medium text-[#57524C] mt-1.5">
              {streakFreeze.tokensAvailable > 0 ? "armed & ready" : "refills on the 1st"}
            </p>
          </div>
        </section>

        {/* How shields work */}
        <section className="space-y-3">
          <h2 className="text-[16px] font-semibold text-[#1B1917]">How shields work</h2>
          <div className="rounded-[24px] bg-white divide-y divide-[#F0ECE6] overflow-hidden">
            {rules.map((rule) => {
              const Icon = rule.icon;
              return (
                <div key={rule.title} className="px-5 py-4 flex items-start gap-3.5">
                  <span className="size-10 rounded-full bg-[#E5F7EB] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="size-4.5 text-[#167A45] stroke-[2.2]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-[#1B1917]">{rule.title}</p>
                    <p className="text-[13px] text-[#57524C] mt-0.5 leading-relaxed">{rule.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Protected Dates */}
        {streakFreeze.frozenDates && streakFreeze.frozenDates.length > 0 && (
          <section className="rounded-[24px] bg-white p-5 space-y-3">
            <h2 className="text-[15px] font-semibold text-[#1B1917]">
              Protected dates ({streakFreeze.frozenDates.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              {streakFreeze.frozenDates.map((d) => (
                <span
                  key={d}
                  className="px-3 py-1 rounded-full bg-[#E5F7EB] text-[#167A45] font-mono text-[12px] font-semibold inline-flex items-center gap-1"
                >
                  <ShieldCheck className="size-3.5" />
                  <span>{d}</span>
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default function StreaksPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)]" />}>
      <StreaksPageContent />
    </Suspense>
  );
}

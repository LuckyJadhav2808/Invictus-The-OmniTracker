"use client";

import { useState, useMemo, Suspense } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { format, subDays, getDay } from "date-fns";
import {
  ArrowLeft,
  Settings,
  RefreshCw,
  LogOut,
  Pencil,
} from "lucide-react";
import { useAuth } from "@/components/shared/AuthProvider";
import { useHabits, useStreaks, useMonthHabitLogs } from "@/lib/queries/goals";
import { YearlyActivityMatrix } from "@/components/profile/YearlyActivityMatrix";
import { soundFX } from "@/components/shared/SoundFX";
import { strobiToast } from "@/lib/utils/toasts";

const UpdateCheckModal = dynamic(
  () => import("@/components/shared/UpdateCheckModal").then((m) => m.UpdateCheckModal),
  { ssr: false }
);

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function ProfilePageContent() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { data: habits = [] } = useHabits();
  const { data: streaks = {} } = useStreaks();

  const dateRange = useMemo(() => {
    const today = new Date();
    return {
      startStr: format(subDays(today, 29), "yyyy-MM-dd"),
      endStr: format(today, "yyyy-MM-dd"),
    };
  }, []);
  const { data: recentLogs = [] } = useMonthHabitLogs(dateRange.startStr, dateRange.endStr);

  const [isUpdateOpen, setIsUpdateOpen] = useState(false);

  const displayName =
    user?.displayName ||
    (user?.email && !user.email.endsWith(".local") ? user.email.split("@")[0] : "") ||
    "Invictus Explorer";
  const email = user?.email || "guest@invictus.local";
  const initial = displayName.charAt(0).toUpperCase();

  const streakValues = Object.values(streaks);
  const currentStreak = streakValues.reduce((m, s) => Math.max(m, s?.currentStreak || 0), 0);
  const longestStreak = streakValues.reduce((m, s) => Math.max(m, s?.longestStreak || 0), 0);

  const { activeRate, peakDay } = useMemo(() => {
    const completed = recentLogs.filter((l) => l.completed);
    if (completed.length === 0) {
      return { activeRate: 0, peakDay: "—" };
    }

    const activeDays = new Set(completed.map((l) => l.date)).size;
    const rate = Math.min(100, Math.round((activeDays / 30) * 100));

    const weekdayCounts = new Array<number>(7).fill(0);
    completed.forEach((l) => {
      const parsed = new Date(l.date);
      if (!isNaN(parsed.getTime())) {
        weekdayCounts[getDay(parsed)] += 1;
      }
    });
    const bestIdx = weekdayCounts.reduce(
      (best, count, idx) => (count > weekdayCounts[best] ? idx : best),
      0
    );
    return {
      activeRate: rate,
      peakDay: weekdayCounts[bestIdx] > 0 ? WEEKDAY_LABELS[bestIdx] : "—",
    };
  }, [recentLogs]);

  const handleSignOut = async () => {
    soundFX.playPop();
    try {
      await signOut();
      router.push("/login");
    } catch {
      strobiToast.error("Couldn't sign out — please try again.");
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-butter)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[1040px] px-5 sm:px-8 pt-4 flex flex-col gap-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/today");
            }}
            className="h-10 px-4 rounded-full bg-white text-[#1B1917] text-[13.5px] font-semibold inline-flex items-center gap-2 shadow-[0_2px_8px_rgba(23,21,19,0.06)] cursor-pointer"
          >
            <ArrowLeft className="size-4 stroke-[2.3]" />
            <span className="hidden sm:inline">Back to Today Overview</span>
            <span className="sm:hidden">Today</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/settings")}
              className="h-10 px-4 rounded-full bg-white text-[#1B1917] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="size-4" />
              <span className="hidden sm:inline">Settings</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setIsUpdateOpen(true);
              }}
              className="hidden sm:inline-flex h-10 px-4 rounded-full bg-white text-[#1B1917] text-[13px] font-semibold items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="size-3.5" />
              <span>Updates</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="h-10 px-4 rounded-full bg-white text-[#B42318] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="size-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Identity Row */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="size-15 rounded-full bg-[#1B1917] text-white font-heading text-[28px] flex items-center justify-center shrink-0">
              {initial}
            </span>
            <div className="min-w-0">
              <h1 className="font-heading text-[40px] sm:text-[48px] leading-[0.95] tracking-[-0.02em] text-[#1B1917] truncate">
                {displayName}
              </h1>
              <p className="font-mono text-[12.5px] text-[#1B1917]/75 mt-1 truncate flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#167A45]" aria-hidden="true" />
                <span>
                  {email} · {habits.length} {habits.length === 1 ? "habit" : "habits"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                router.push("/settings");
              }}
              className="h-10 px-5 rounded-full bg-[#1B1917] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
            >
              <Pencil className="size-3.5" />
              <span>Edit Profile</span>
            </button>
          </div>
        </section>

        {/* 4 Stat Cards (real telemetry, zero fake placeholders) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Current Streak", val: `${currentStreak}d` },
            { label: "Longest Streak", val: `${longestStreak}d` },
            { label: "Active Rate (30d)", val: `${activeRate}%` },
            { label: "Peak Day", val: peakDay },
          ].map((stat) => (
            <div key={stat.label} className="rounded-[24px] bg-white p-5">
              <p className="text-[12.5px] font-medium text-[#57524C]">{stat.label}</p>
              <p className="font-heading text-[36px] sm:text-[42px] leading-none text-[#1B1917] mt-1 tabular-nums">
                {stat.val}
              </p>
            </div>
          ))}
        </section>

        {/* Live 365-Day Momentum Matrix */}
        <section className="rounded-[26px] bg-white p-4 sm:p-5 overflow-hidden">
          <YearlyActivityMatrix title="365-Day Life Momentum Matrix" />
        </section>
      </div>

      {isUpdateOpen && (
        <UpdateCheckModal
          open={isUpdateOpen}
          onOpenChange={setIsUpdateOpen}
          autoCheck={true}
        />
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-butter)]" />}>
      <ProfilePageContent />
    </Suspense>
  );
}

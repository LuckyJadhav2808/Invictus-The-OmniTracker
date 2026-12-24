"use client";

import { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import {
  useHabits,
  useToggleHabitLog,
  useHabitLogs,
  useMonthHabitLogs,
  useStreaks,
  useStreakFreeze,
  useWaterLog,
  useLogWater,
} from "@/lib/queries/goals";
import { useUserAchievements } from "@/lib/queries/achievements";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { HabitsCockpitSkeleton, HabitsListSkeleton } from "@/components/shared/NeobrutalistSkeleton";
import { HeaderProfileActions } from "@/components/shared/HeaderProfileActions";
import { StrobiCompanion, type StrobiState } from "@/components/mascot/StrobiCompanion";
import { soundFX } from "@/components/shared/SoundFX";
import {
  Target,
  ShieldCheck,
  Moon,
  Bell,
  ChevronDown,
  ChevronUp,
  Search,
  MoreHorizontal,
  Sparkles,
  Plus,
  Sun,
  Dumbbell,
  Droplet,
  Utensils,
  BarChart2,
  Check,
  CheckCheck,
  ChevronRight,
  User,
  Calendar,
} from "lucide-react";
import { format, getDay, startOfWeek, addDays, subDays, parseISO } from "date-fns";
import { toast, strobiToast } from "@/lib/utils/toasts";
import { useUIStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";
import { getPastelBadgeStyle } from "@/lib/ui/category-colors";
import { useIdlePrefetch } from "@/lib/hooks/useIdlePrefetch";
import { useSearchParams, useRouter } from "next/navigation";
import type { Habit } from "@/types";

interface WaterLogWithGoal {
  id: string;
  date: string;
  amount: number;
  waterGoal?: number;
}

function GoalsPageContent() {
  const { selectedDate, setSelectedDate } = useUIStore();
  const searchParams = useSearchParams();
  const router = useRouter();
  useIdlePrefetch([
    "/goals/new",
    "/goals/gym",
    "/goals/nutrition",
    "/goals/water",
    "/goals/streaks",
    "/goals/reminders",
  ]);
  const tabParam = searchParams.get("tab");
  const actionParam = searchParams.get("action");
  const todayStr = format(new Date(), "yyyy-MM-dd");

  // Sub-page & deep-link routing
  useEffect(() => {
    if (tabParam === "gym") router.replace("/goals/gym");
    else if (tabParam === "nutrition") router.replace("/goals/nutrition");
    else if (tabParam === "calendar" || tabParam === "analytics") router.replace("/goals/analytics");
  }, [tabParam, router]);

  useEffect(() => {
    if (actionParam === "new-habit") router.push("/goals/new");
    else if (actionParam === "quick-meal") router.push("/goals/nutrition");
    else if (actionParam === "quick-workout") router.push("/goals/gym");
    else if (actionParam === "water") router.push("/goals/water");
    else if (actionParam === "body") router.push("/goals/body");
    else if (actionParam === "reminders") router.push("/goals/reminders");
    else if (actionParam === "streaks") router.push("/goals/streaks");
  }, [actionParam, router]);

  // UI state
  const [showAllHabits, setShowAllHabits] = useState(false);
  const [isToolsSheetOpen, setIsToolsSheetOpen] = useState(false);
  const [isWeekSheetOpen, setIsWeekSheetOpen] = useState(false);
  const [habitStatusFilter, setHabitStatusFilter] = useState<"all" | "pending" | "completed">("all");

  // Data queries
  const { data: waterLogRaw } = useWaterLog(selectedDate);
  const waterLog: WaterLogWithGoal = (waterLogRaw as WaterLogWithGoal) || {
    id: selectedDate,
    date: selectedDate,
    amount: 0,
  };
  const logWaterMutation = useLogWater();
  const waterLogged = waterLog.amount || 0;
  const waterTarget = waterLog.waterGoal || 2000;

  const { data: habits = [], isLoading: habitsLoading } = useHabits();
  const { data: streaks = {} } = useStreaks();
  const {
    data: streakFreeze = {
      userId: "",
      tokensAvailable: 1,
      lastMonthlyCredit: "",
      frozenDates: [],
      autoShieldEvent: null,
    },
  } = useStreakFreeze();
  const { data: logs = [] } = useHabitLogs(selectedDate);
  const toggleLogMutation = useToggleHabitLog();
  const achievements = useUserAchievements();

  const currentDateObj = useMemo(() => {
    try {
      const parsed = parseISO(selectedDate);
      return isNaN(parsed.getTime()) ? new Date() : parsed;
    } catch {
      return new Date();
    }
  }, [selectedDate]);

  // Active 7-Day Window for weekly rhythm percentage
  const weekRange = useMemo(() => {
    const start = startOfWeek(currentDateObj, { weekStartsOn: 1 });
    const end = addDays(start, 6);
    return {
      startStr: format(start, "yyyy-MM-dd"),
      endStr: format(end, "yyyy-MM-dd"),
    };
  }, [currentDateObj]);

  const { data: weekLogs = [] } = useMonthHabitLogs(weekRange.startStr, weekRange.endStr);

  const logWater = useCallback(
    async (amount: number) => {
      try {
        soundFX.playSplash();
        await logWaterMutation.mutateAsync({ date: selectedDate, amount });
      } catch {
        strobiToast.error("Failed to log water");
      }
    },
    [logWaterMutation, selectedDate]
  );

  // Route contextual flower-menu events directly to redesigned sub-pages
  useEffect(() => {
    const handleOpenNewHabit = () => {
      soundFX.playPop();
      router.push("/goals/new");
    };
    const handleQuickWater = (e: Event) => {
      const custom = e as CustomEvent<{ amount?: number }>;
      logWater(custom.detail?.amount || 250);
    };
    const handleOpenWaterModal = () => {
      soundFX.playPop();
      router.push("/goals/water");
    };
    const handleOpenQuickMeal = () => {
      soundFX.playPop();
      router.push("/goals/nutrition");
    };
    const handleOpenQuickWorkout = () => {
      soundFX.playPop();
      router.push("/goals/gym");
    };
    const handleOpenReflection = () => {
      soundFX.playPop();
      soundFX.vibrate(15);
      router.push("/goals/recovery");
    };

    window.addEventListener("invictus:open-new-habit", handleOpenNewHabit);
    window.addEventListener("invictus:quick-log-water", handleQuickWater);
    window.addEventListener("invictus:open-water-modal", handleOpenWaterModal);
    window.addEventListener("invictus:open-quick-meal", handleOpenQuickMeal);
    window.addEventListener("invictus:open-quick-workout", handleOpenQuickWorkout);
    window.addEventListener("invictus:goals-open-reflection", handleOpenReflection);

    return () => {
      window.removeEventListener("invictus:open-new-habit", handleOpenNewHabit);
      window.removeEventListener("invictus:quick-log-water", handleQuickWater);
      window.removeEventListener("invictus:open-water-modal", handleOpenWaterModal);
      window.removeEventListener("invictus:open-quick-meal", handleOpenQuickMeal);
      window.removeEventListener("invictus:open-quick-workout", handleOpenQuickWorkout);
      window.removeEventListener("invictus:goals-open-reflection", handleOpenReflection);
    };
  }, [logWater, router]);

  const handleToggleLog = useCallback(
    async (habitId: string, completed: boolean, dateStr: string = selectedDate) => {
      const targetHabit = habits.find((h) => h.id === habitId);
      const title = targetHabit ? targetHabit.title : "Habit";

      try {
        await toggleLogMutation.mutateAsync({
          habitId,
          date: dateStr,
          completed,
        });
        if (completed) {
          strobiToast.habits(`Logged "${title}"`, {
            quip: "Consistency compounds every day.",
          });
        } else {
          strobiToast.habits(`Unchecked "${title}"`);
        }
      } catch {
        strobiToast.error(`Failed to update "${title}"`);
      }
    },
    [habits, selectedDate, toggleLogMutation]
  );

  const isCompletedToday = useCallback(
    (habitId: string) => logs.some((l) => l.habitId === habitId && l.completed),
    [logs]
  );

  const isHabitRestDay = useCallback(
    (habit: Habit, dateStr: string = selectedDate) => {
      const freq = habit.frequency as { type?: string; daysOfWeek?: number[] } | undefined;
      if (
        freq?.type === "customDays" &&
        Array.isArray(freq.daysOfWeek) &&
        freq.daysOfWeek.length > 0
      ) {
        try {
          const dayOfWeek = getDay(parseISO(dateStr));
          return !freq.daysOfWeek.includes(dayOfWeek);
        } catch {
          return false;
        }
      }
      return false;
    },
    [selectedDate]
  );

  const dueTodayHabits = useMemo(
    () => habits.filter((h) => !isHabitRestDay(h)),
    [habits, isHabitRestDay]
  );
  const completedTodayHabits = useMemo(
    () => habits.filter((h) => isCompletedToday(h.id)),
    [habits, isCompletedToday]
  );
  const pendingTodayHabits = useMemo(
    () => habits.filter((h) => !isCompletedToday(h.id) && !isHabitRestDay(h)),
    [habits, isCompletedToday, isHabitRestDay]
  );

  const dailyCompletionPercent = useMemo(() => {
    if (dueTodayHabits.length > 0) {
      const doneDue = completedTodayHabits.filter((h) => !isHabitRestDay(h)).length;
      return Math.round((doneDue / dueTodayHabits.length) * 100);
    }
    if (habits.length > 0 && completedTodayHabits.length === habits.length) return 100;
    return 0;
  }, [dueTodayHabits.length, completedTodayHabits, habits.length, isHabitRestDay]);

  const isAllDueCompleted = dueTodayHabits.length > 0 && pendingTodayHabits.length === 0;

  // 1-Tap Bulk Check / Reset Habits for active day (Shift+⌘A / Alt+A)
  const handleCheckAllDue = useCallback(async () => {
    if (dueTodayHabits.length === 0) return;
    soundFX.playPop();
    soundFX.vibrate(25);

    if (isAllDueCompleted) {
      try {
        await Promise.all(
          completedTodayHabits.map((h) =>
            toggleLogMutation.mutateAsync({
              habitId: h.id,
              date: selectedDate,
              completed: false,
            })
          )
        );
        strobiToast.habits(`Reset ${completedTodayHabits.length} habits`);
      } catch {
        strobiToast.error("Failed to reset habits");
      }
      return;
    }

    try {
      await Promise.all(
        pendingTodayHabits.map((h) =>
          toggleLogMutation.mutateAsync({
            habitId: h.id,
            date: selectedDate,
            completed: true,
          })
        )
      );
      soundFX.playCompleteChime();
      soundFX.vibrate([40, 60, 100]);
      strobiToast.habits(`All ${dueTodayHabits.length} habits completed`, {
        quip: "Every single one checked off today.",
      });
    } catch {
      strobiToast.error("Failed to check all habits");
    }
  }, [
    isAllDueCompleted,
    completedTodayHabits,
    pendingTodayHabits,
    selectedDate,
    dueTodayHabits.length,
    toggleLogMutation,
  ]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (
        (e.shiftKey && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") ||
        (e.altKey && e.key.toLowerCase() === "a")
      ) {
        e.preventDefault();
        handleCheckAllDue();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleCheckAllDue]);

  const displayedHabits = useMemo(() => {
    return habits
      .filter((habit) => {
        const isDone = isCompletedToday(habit.id);
        const isRest = isHabitRestDay(habit);
        if (habitStatusFilter === "pending") return !isDone && !isRest;
        if (habitStatusFilter === "completed") return isDone;
        return true;
      })
      .sort((a, b) => Number(isCompletedToday(a.id)) - Number(isCompletedToday(b.id)));
  }, [habits, habitStatusFilter, isCompletedToday, isHabitRestDay]);

  const visibleHabits = useMemo(() => {
    return !showAllHabits && displayedHabits.length > 6
      ? displayedHabits.slice(0, 6)
      : displayedHabits;
  }, [showAllHabits, displayedHabits]);

  const longestStreakValue = useMemo(
    () => Object.values(streaks).reduce((max, s) => Math.max(max, s.longestStreak), 0),
    [streaks]
  );

  const weeklyAveragePercent = useMemo(() => {
    return dueTodayHabits.length > 0 && weekLogs.length > 0
      ? Math.min(100, Math.round((weekLogs.length / Math.max(1, habits.length * 7)) * 100))
      : dailyCompletionPercent;
  }, [dueTodayHabits.length, weekLogs.length, habits.length, dailyCompletionPercent]);

  const strobiState: StrobiState = isAllDueCompleted
    ? "celebrate"
    : longestStreakValue >= 3
    ? "fire"
    : "idle";

  const isViewingToday = selectedDate === todayStr;

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-sky)] text-ink select-none pb-28 lg:pb-12 transition-colors">
      {/* ================= CLEAN STITCH TOP UTILITY BAR ================= */}
      <header className="w-full max-w-[1040px] mx-auto px-5 sm:px-8 pt-4 pb-2 flex items-center justify-between lg:justify-end gap-2.5">
        <HeaderProfileActions />

        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("invictus:open-command-palette"));
            }
          }}
          className="hidden lg:inline-flex items-center gap-2 h-10 px-4 rounded-full bg-surface text-ink font-mono text-[12px] font-medium hover:opacity-90 active:scale-95 transition-all cursor-pointer"
        >
          <Search className="size-3.5 text-[#57524C]" />
          <span>⌘K Search</span>
        </button>

        <button
          type="button"
          aria-label="Health tools and modules"
          onClick={() => {
            soundFX.playPop();
            setIsToolsSheetOpen(true);
          }}
          className="size-10 rounded-full bg-surface text-ink flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
        >
          <MoreHorizontal className="size-5 stroke-[2.2]" />
        </button>
      </header>

      {/* ================= MAIN BREATHABLE CONTENT ================= */}
      <main className="w-full max-w-[1040px] mx-auto px-5 sm:px-8 py-3 flex flex-col gap-7">
        {/* Hero Header */}
        <section className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="font-heading text-[44px] sm:text-[54px] leading-[1.05] tracking-[-0.02em] text-ink">
              <span className="lg:hidden">Habits</span>
              <span className="hidden lg:inline">Habits &amp; Health</span>
            </h1>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setIsWeekSheetOpen(true);
                }}
                className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] cursor-pointer"
              >
                <span className="size-2 rounded-full bg-[#1B1917] shrink-0" />
                <span>{format(currentDateObj, "d MMM · EEEE")}</span>
                <ChevronDown className="size-4" />
              </button>

              {!isViewingToday && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    setSelectedDate(todayStr);
                  }}
                  className="px-2.5 py-0.5 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[11.5px] font-semibold active:scale-95 transition-transform cursor-pointer"
                >
                  Today
                </button>
              )}

              <span className="px-3 py-0.5 rounded-full bg-surface font-mono text-[11.5px] font-medium text-ink tabular-nums">
                LVL {achievements.userLevel} · {achievements.totalXP} XP
              </span>
            </div>
          </div>

          {/* Live Die-Cut Sticker Strobi with Fitness Headband */}
          <div className="rotate-6 shrink-0">
            <StrobiCompanion
              size={72}
              state={strobiState}
              streakDays={longestStreakValue}
              gear="fitness"
              title="Strobi — Tap for a habit boost"
            />
          </div>
        </section>

        {/* 3-Up (Laptop) / 2-Up (Mobile) Lively Sticker Cards */}
        <section aria-label="Habits snapshot" className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 pt-1">
          {/* Card 1: Rhythm (Gold) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/goals/analytics");
            }}
            className="relative rounded-[24px] bg-[var(--pastel-gold)] p-4 sm:p-5 text-left flex flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            <span className="absolute -top-3.5 -right-1.5 rotate-6 pointer-events-none" aria-hidden="true">
              <svg width="46" height="46" viewBox="0 0 64 64" fill="none">
                <circle cx="32" cy="32" r="24" fill="#FFFFFF" />
                <circle cx="32" cy="32" r="19" fill="#67C7E4" />
                <path
                  d="M32 18L35.5 27.5L45 31L35.5 34.5L32 44L28.5 34.5L19 31L28.5 27.5L32 18Z"
                  fill="#E6BA62"
                  stroke="#1B1917"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="pr-7">
              <p className="text-[16px] font-semibold text-ink leading-tight">
                <span className="lg:hidden">Rhythm</span>
                <span className="hidden lg:inline">Today&apos;s rhythm</span>
              </p>
              <p className="text-[12.5px] text-[#1B1917]/70 mt-0.5">
                {weeklyAveragePercent}% week ·{" "}
                {dueTodayHabits.length === 0 ? "Ready" : `${completedTodayHabits.length}/${dueTodayHabits.length}`}
              </p>
            </div>
            <div className="flex flex-col gap-0.5">
              <p className="font-heading text-[34px] sm:text-[38px] text-ink tabular-nums leading-none">
                {dailyCompletionPercent}%
              </p>
              <span className="text-[12.5px] text-[#1B1917]/70">
                {dailyCompletionPercent === 0
                  ? "not started yet"
                  : dailyCompletionPercent >= 100
                  ? "all done!"
                  : "keep going"}
              </span>
            </div>
          </button>

          {/* Card 2: Health & Tools (Desktop Only — White) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setIsToolsSheetOpen(true);
            }}
            className="hidden lg:flex relative rounded-[24px] bg-surface p-5 text-left flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            <span className="absolute -top-3.5 -right-1.5 rotate-6 pointer-events-none" aria-hidden="true">
              <svg width="46" height="46" viewBox="0 0 64 64" fill="none">
                <circle cx="32" cy="32" r="24" fill="#FFFFFF" />
                <circle cx="32" cy="32" r="19" fill="#8FD1A2" />
                <path
                  d="M24 33C24 27.5 28.5 23 34 23C34 28.5 29.5 33 24 33Z"
                  fill="#FAF7F2"
                  stroke="#1B1917"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M28 38C28 33.5 31.5 30 36 30C36 34.5 32.5 38 28 38Z"
                  fill="#E6BA62"
                  stroke="#1B1917"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="pr-7">
              <p className="text-[16px] font-semibold text-ink leading-tight">
                Hydration
              </p>
              <p className="text-[12.5px] text-[#1B1917]/70 mt-0.5 tabular-nums">
                {waterLogged} / {waterTarget} ml today
              </p>
            </div>
            <div className="flex flex-col gap-0.5">
              <p className="font-heading text-[38px] text-ink tabular-nums leading-none">
                {Math.min(100, Math.round((waterLogged / Math.max(1, waterTarget)) * 100))}%
              </p>
              <span className="text-[12.5px] text-[#1B1917]/70">water · Tap for tools</span>
            </div>
          </button>

          {/* Card 3: Streak (White on mobile, Mint on laptop) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/goals/streaks");
            }}
            className="relative rounded-[24px] bg-surface lg:bg-[var(--pastel-mint)] p-4 sm:p-5 text-left flex flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            <span className="absolute -top-3.5 -right-1.5 rotate-6 pointer-events-none" aria-hidden="true">
              <svg width="46" height="46" viewBox="0 0 64 64" fill="none">
                <circle cx="32" cy="32" r="24" fill="#FFFFFF" />
                <circle cx="32" cy="32" r="19" fill="#F2A79A" />
                <path
                  d="M33 17C33 17 41 24 41 32C41 37.5 37 41 32 41C27 41 23 37.5 23 32C23 27.5 25.5 24 27.5 22C27.5 22 28.5 25.5 30.5 25.5C32.5 25.5 33 22.5 33 17Z"
                  fill="#E6BA62"
                  stroke="#1B1917"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="pr-7">
              <p className="text-[16px] font-semibold text-ink leading-tight">Streak</p>
              <p className="text-[12.5px] text-[#1B1917]/70 mt-0.5">
                {streakFreeze.tokensAvailable}/2 savers · View shields
              </p>
            </div>
            <div className="flex flex-col gap-0.5">
              <p className="font-heading text-[34px] sm:text-[38px] text-ink tabular-nums leading-none">
                {longestStreakValue}d
              </p>
              <span className="text-[12.5px] text-[#1B1917]/70">longest streak</span>
            </div>
          </button>
        </section>

        {/* ================= EMPTY STATE OR POPULATED LIST ================= */}
        {habitsLoading ? (
          <HabitsListSkeleton count={3} />
        ) : habits.length === 0 ? (
          <section className="flex-1 flex flex-col items-center justify-center text-center py-10 sm:py-16 gap-5">
            <div className="flex items-center justify-center gap-1.5">
              <span className="size-14 rounded-[18px] bg-surface ring-[4px] ring-white sticker-cut flex items-center justify-center -rotate-6 translate-y-1">
                <Sun className="size-6 text-ink stroke-[2]" />
              </span>
              <span className="relative z-10 size-16 rounded-[20px] bg-[var(--pastel-coral)] ring-[4px] ring-white sticker-cut flex items-center justify-center -translate-y-1">
                <Dumbbell className="size-7 text-ink stroke-[2]" />
              </span>
              <span className="size-14 rounded-[18px] bg-[var(--pastel-gold)] ring-[4px] ring-white sticker-cut flex items-center justify-center rotate-6 translate-y-1">
                <Droplet className="size-6 text-ink stroke-[2]" />
              </span>
            </div>

            <div className="space-y-1.5 max-w-sm">
              <h2 className="font-heading text-[40px] sm:text-[46px] leading-[1.05] tracking-[-0.02em] text-ink">
                No habits yet.
              </h2>
              <p className="text-[15px] text-[#1B1917]/75">
                Pick a routine from the vault or craft your own.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 w-full max-w-xs sm:max-w-none pt-1">
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  router.push("/goals/habits");
                }}
                className="h-13 sm:h-12 px-7 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <Sparkles className="size-4" />
                <span>Explore Vault (50+ presets)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  router.push("/goals/new");
                }}
                className="h-13 sm:h-12 px-7 rounded-full bg-surface text-ink text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <Plus className="size-4.5 stroke-[2.2]" />
                <span>Create custom habit</span>
              </button>
            </div>
          </section>
        ) : (
          <div className="space-y-3.5">
            {/* Active Habits Header + Vault & + Habit Pills */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-heading text-[22px] sm:text-[24px] leading-tight text-ink">
                Active habits
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    router.push("/goals/habits");
                  }}
                  className="h-9 px-3.5 rounded-full bg-surface text-ink text-[12.5px] font-semibold inline-flex items-center gap-1 transition-transform active:scale-95 cursor-pointer"
                >
                  <Sparkles className="size-3.5" />
                  <span>Vault</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    router.push("/goals/new");
                  }}
                  className="h-9 px-3.5 text-[12.5px] font-semibold rounded-full bg-[#1B1917] text-[#FAF7F2] inline-flex items-center gap-1 transition-transform active:scale-95 cursor-pointer"
                >
                  <Plus className="size-3.5 stroke-[2.5]" />
                  <span>Habit</span>
                </button>
              </div>
            </div>

            {/* Filter Pills (All / Due / Done) + Bulk Check All */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface/55">
                {(
                  [
                    { id: "all", label: "All", count: habits.length },
                    { id: "pending", label: "Due", count: pendingTodayHabits.length },
                    { id: "completed", label: "Done", count: completedTodayHabits.length },
                  ] as const
                ).map((tab) => {
                  const active = habitStatusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        soundFX.playPop();
                        setHabitStatusFilter(tab.id);
                      }}
                      className={cn(
                        "h-8 px-3 rounded-full text-[12px] font-semibold transition-all cursor-pointer inline-flex items-center gap-1",
                        active
                          ? "bg-[#1B1917] text-[#FAF7F2]"
                          : "text-[#1B1917]/70 hover:text-[#1B1917]"
                      )}
                    >
                      <span>{tab.label}</span>
                      <span className="font-mono text-[11px] opacity-80 tabular-nums">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {dueTodayHabits.length > 0 && (
                <button
                  type="button"
                  onClick={handleCheckAllDue}
                  title="Check or reset all due habits (Shift+⌘A)"
                  className="h-8 px-3 rounded-full bg-surface/75 hover:bg-surface-hover text-ink text-[12px] font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                >
                  <CheckCheck className="size-3.5" />
                  <span>{isAllDueCompleted ? "Reset all" : "Check all"}</span>
                </button>
              )}
            </div>

            {/* Filtered Empty State */}
            {displayedHabits.length === 0 ? (
              <div className="rounded-[24px] bg-surface/80 p-7 text-center space-y-2">
                <Target className="size-6 text-[#6F6A62] mx-auto" />
                <p className="text-[14px] font-medium text-ink">
                  {habitStatusFilter === "pending"
                    ? "All caught up for today."
                    : habitStatusFilter === "completed"
                    ? "No habits completed yet today."
                    : "No habits found."}
                </p>
                {habitStatusFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setHabitStatusFilter("all")}
                    className="text-[12.5px] font-semibold text-ink underline underline-offset-2 cursor-pointer"
                  >
                    Show all habits
                  </button>
                )}
              </div>
            ) : (
              /* Split-Interactive Cards: Circle toggles done, Card body opens /goals/[habitId] */
              <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-2 lg:gap-3">
                {visibleHabits.map((habit, idx) => {
                  const isDone = isCompletedToday(habit.id);
                  const isRest = isHabitRestDay(habit);
                  const streakCount = streaks[habit.id]?.currentStreak || 0;
                  const badgePalette = [
                    "bg-[var(--pastel-gold)]",
                    "bg-[var(--pastel-sky)]",
                    "bg-[var(--pastel-mint)]",
                    "bg-[var(--pastel-coral)]",
                  ];
                  const habitTint = getPastelBadgeStyle(habit.color);
                  const pillBg = isDone
                    ? "bg-surface-recessed text-[#57524C]"
                    : isRest
                    ? "bg-surface-recessed text-[#6F6A62]"
                    : `${badgePalette[idx % badgePalette.length]} text-ink`;

                  return (
                    <div
                      key={habit.id}
                      className={cn(
                        "w-full rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3 transition-all",
                        isDone ? "bg-surface/75" : "bg-surface hover:bg-surface-hover"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleLog(habit.id, !isDone)}
                        aria-label={isDone ? `Uncheck ${habit.title}` : `Complete ${habit.title}`}
                        style={
                          isDone
                            ? { backgroundColor: habitTint.bg, color: habitTint.ink }
                            : { borderColor: habitTint.bg }
                        }
                        className={cn(
                          "size-7 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-90 cursor-pointer",
                          isDone ? "" : "border-[2.5px] bg-transparent"
                        )}
                      >
                        {isDone && <Check className="size-3.5 stroke-[2.8]" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playPop();
                          router.push(`/goals/${habit.id}`);
                        }}
                        className="flex-1 min-w-0 flex items-center justify-between gap-2.5 text-left cursor-pointer group"
                      >
                        <span className="min-w-0">
                          <span
                            className={cn(
                              "block text-[15.5px] font-semibold leading-tight truncate",
                              isDone ? "text-[#57524C] line-through" : "text-ink"
                            )}
                          >
                            {habit.title}
                          </span>
                          <span className="block text-[12.5px] text-[#57524C] dark:text-[#C4BDB3] leading-tight mt-0.5 truncate">
                            {habit.reminderTime || "Anytime"}
                            {isDone ? " · Done" : isRest ? " · Rest day" : ""}
                          </span>
                        </span>

                        <span className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={cn(
                              "px-2.5 py-0.5 rounded-full font-mono text-[12px] font-medium tabular-nums",
                              pillBg
                            )}
                          >
                            {isRest ? "Rest" : streakCount > 0 ? `${streakCount}d` : "New"}
                          </span>
                          <ChevronRight className="size-4 text-[#A39D94] group-hover:text-[#1B1917] transition-colors" />
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {displayedHabits.length > 6 && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setShowAllHabits((prev) => !prev);
                }}
                className="w-full py-3 rounded-full bg-surface/80 text-[13.5px] font-semibold text-ink flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {showAllHabits ? (
                  <>
                    <ChevronUp className="size-4" />
                    <span>Show less</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="size-4" />
                    <span>See all {displayedHabits.length} habits</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </main>

      {/* ================= PICK A DAY BOTTOM SHEET ================= */}
      <BottomSheet
        open={isWeekSheetOpen}
        onOpenChange={setIsWeekSheetOpen}
        title="Pick a day"
      >
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {Array.from({ length: 7 }).map((_, i) => {
              const d = addDays(subDays(currentDateObj, 3), i);
              const dateStr = format(d, "yyyy-MM-dd");
              const isSelected = dateStr === selectedDate;
              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    setSelectedDate(dateStr);
                    setIsWeekSheetOpen(false);
                  }}
                  className={cn(
                    "py-2.5 rounded-full flex flex-col items-center justify-center transition-all cursor-pointer active:scale-95",
                    isSelected
                      ? "bg-[#1B1917] text-[#FAF7F2]"
                      : "text-[#57524C] hover:bg-surface-hover"
                  )}
                >
                  <span className="text-[11px] font-medium leading-none">
                    {format(d, "EEE").slice(0, 3)}
                  </span>
                  <span className="font-mono text-[13px] font-semibold mt-1 tabular-nums leading-none">
                    {format(d, "d")}
                  </span>
                </button>
              );
            })}
          </div>

          {!isViewingToday && (
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setSelectedDate(todayStr);
                setIsWeekSheetOpen(false);
              }}
              className="w-full h-11 rounded-full bg-surface-recessed text-ink text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Calendar className="size-4" />
              <span>Jump back to today</span>
            </button>
          )}
        </div>
      </BottomSheet>

      {/* ================= HEALTH & TOOLS BOTTOM SHEET ================= */}
      <BottomSheet
        open={isToolsSheetOpen}
        onOpenChange={setIsToolsSheetOpen}
        title="Health & tools"
      >
        <div className="divide-y divide-[#F0ECE6] py-1">
          {[
            { label: "Gym & training", sub: "Workouts, timers & anatomy", icon: Dumbbell, bg: "bg-[var(--pastel-gold)]", action: () => router.push("/goals/gym") },
            { label: "Diet & nutrition", sub: "Meals & daily macros", icon: Utensils, bg: "bg-[var(--pastel-butter)]", action: () => router.push("/goals/nutrition") },
            { label: "Water tracker", sub: `${waterLogged} / ${waterTarget} ml today`, icon: Droplet, bg: "bg-[var(--pastel-sky)]", action: () => router.push("/goals/water") },
            { label: "Recovery & sleep", sub: "Rest & mood journal", icon: Moon, bg: "bg-[var(--pastel-lavender)]", action: () => router.push("/goals/recovery") },
            { label: "Body profile", sub: "Weight, age & hydration baseline", icon: User, bg: "bg-[var(--pastel-rose)]", action: () => router.push("/goals/body") },
            { label: "Reminders & alerts", sub: "Daily habit nudges", icon: Bell, bg: "bg-[var(--pastel-butter)]", action: () => router.push("/goals/reminders") },
            { label: "Streak shields", sub: `${streakFreeze.tokensAvailable}/2 savers ready`, icon: ShieldCheck, bg: "bg-[var(--pastel-mint)]", action: () => router.push("/goals/streaks") },
            { label: "Analytics & trends", sub: "Streaks & heatmaps", icon: BarChart2, bg: "bg-[var(--pastel-lavender)]", action: () => router.push("/goals/analytics") },
            { label: "All habits vault", sub: "Full list & templates", icon: Target, bg: "bg-[var(--pastel-coral)]", action: () => router.push("/goals/habits") },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.label}
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setIsToolsSheetOpen(false);
                  tool.action();
                }}
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-80 cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <span className={cn("size-10 rounded-full flex items-center justify-center shrink-0", tool.bg)}>
                    <Icon className="size-4.5 text-ink stroke-[2.1]" />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-ink leading-tight">
                      {tool.label}
                    </span>
                    <span className="block text-[12.5px] text-[#57524C] mt-0.5">
                      {tool.sub}
                    </span>
                  </span>
                </span>
                <ChevronRight className="size-4.5 text-[#A39D94]" />
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
}

export default function GoalsPage() {
  return (
    <Suspense fallback={<HabitsCockpitSkeleton />}>
      <GoalsPageContent />
    </Suspense>
  );
}

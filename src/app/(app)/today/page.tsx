"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "@/components/shared/AuthProvider";
import { useUIStore } from "@/store/ui-store";
import {
  useHabits,
  useHabitLogs,
  useToggleHabitLog,
  useStreaks,
  useStreakFreeze,
  useMoodLog,
  useSaveMoodLog,
  useWaterLog,
  useLogWater,
  useHealthProfile,
} from "@/lib/queries/goals";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import {
  useTransactions,
  useCategories,
  useAddTransaction,
  useBudgetPreferences,
} from "@/lib/queries/money";
import { useTasks, useUpdateTask, useCreateTask } from "@/lib/queries/tasks";
import { computeMonthlyBudgetStats } from "@/lib/utils/budget-rollover";
import { toast, strobiToast } from "@/lib/utils/toasts";
import {
  Shield,
  Moon,
  Droplet,
  Plus,
  FileText,
  Search,
  MoreHorizontal,
  ChevronDown,
  ChevronRight,
  Repeat,
  Sun,
  ListChecks,
  Dumbbell,
  Utensils,
  Wallet,
  Check,
  Calendar,
  SlidersHorizontal,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  format,
  parseISO,
  addDays,
  subDays,
  isToday as checkIsToday,
} from "date-fns";
import { useQueryState, parseAsString } from "nuqs";

import { BottomSheet } from "@/components/mobile/BottomSheet";
import { StrobiCompanion, type StrobiState } from "@/components/mascot/StrobiCompanion";
import { computeDailyConquestScore } from "@/components/today/useTodayCockpitViewModel";
import { useSyncNativeQuickLogs } from "@/lib/native/useSyncNativeQuickLogs";

// Dynamic imports for heavy drawers and celebrations
const RetroStickyScratchpadDrawer = dynamic(
  () =>
    import("@/components/today/RetroStickyScratchpadDrawer").then(
      (m) => m.RetroStickyScratchpadDrawer
    ),
  { ssr: false }
);
const EveningCloseoutDrawer = dynamic(
  () =>
    import("@/components/today/EveningCloseoutDrawer").then(
      (m) => m.EveningCloseoutDrawer
    ),
  { ssr: false }
);
const ConfettiCelebration = dynamic(
  () =>
    import("@/components/common/ConfettiCelebration").then(
      (m) => m.ConfettiCelebration
    ),
  { ssr: false }
);

interface StreakEntry {
  currentStreak?: number;
}

export default function TodayPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { selectedDate, setSelectedDate } = useUIStore();

  // Queries
  const { data: habits = [] } = useHabits();
  const { data: logs = [] } = useHabitLogs(selectedDate);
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
  const toggleHabitMutation = useToggleHabitLog();

  const { data: transactions = [] } = useTransactions();
  const { data: categories = [] } = useCategories();
  const addTransactionMutation = useAddTransaction();

  const { data: tasks = [] } = useTasks();
  const updateTaskMutation = useUpdateTask();
  const createTaskMutation = useCreateTask();

  const { data: moodLog } = useMoodLog(selectedDate);
  const saveMoodMutation = useSaveMoodLog();

  // Hydration sync
  const { data: waterLog = { id: selectedDate, date: selectedDate, amount: 0 } } =
    useWaterLog(selectedDate);
  const { data: healthProfile } = useHealthProfile();
  const logWaterMutation = useLogWater();
  const waterTarget = healthProfile?.waterGoal || 2000;
  const waterAmount = waterLog?.amount || 0;

  const handleQuickLogWater = useCallback(
    (amount = 250) => {
      soundFX.playSplash();
      soundFX.vibrate(15);
      logWaterMutation.mutate({ date: selectedDate, amount });
      strobiToast.today(`Logged +${amount}ml water! 💧`, {
        quip: "Vitality recharged! Keep pacing strong.",
      });
    },
    [logWaterMutation, selectedDate]
  );

  // User Cloud Budget Preferences
  const { data: cloudBudgetPrefs } = useBudgetPreferences();

  // Android Hardware Back-Button & URL Drawer State Sync (nuqs)
  const [activeModal, setActiveModal] = useQueryState(
    "modal",
    parseAsString.withOptions({ history: "push", shallow: true })
  );

  const isMenuOpen = activeModal === "menu";
  const isCloseoutDrawerOpen = activeModal === "closeout";
  const isScratchpadDrawerOpen = activeModal === "scratchpad";
  const isWeekSheetOpen = activeModal === "week-picker";

  const setModal = useCallback(
    (name: string) => (open: boolean | ((prev: boolean) => boolean)) => {
      const isOpen = typeof open === "function" ? open(activeModal === name) : open;
      setActiveModal(isOpen ? name : null);
    },
    [activeModal, setActiveModal]
  );

  const setIsMenuOpen = setModal("menu");
  const setIsCloseoutDrawerOpen = setModal("closeout");
  const setIsScratchpadDrawerOpen = setModal("scratchpad");
  const setIsWeekSheetOpen = setModal("week-picker");

  const [showConfetti, setShowConfetti] = useState(false);
  const previousConqueredRef = useRef(false);
  const isInitialMountRef = useRef(true);

  // Currency resolution
  const [currency, setCurrency] = useState("INR");
  useEffect(() => {
    if (user?.currency) setCurrency(user.currency);
    else if (typeof window !== "undefined") {
      const stored = localStorage.getItem("invictus_user_profile");
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as { currency?: string };
          if (parsed.currency) setCurrency(parsed.currency);
        } catch {}
      }
    }
  }, [user]);

  // Contextual Event Listeners — route creation/settings actions to redesigned sub-pages
  useEffect(() => {
    const handleOpenReflection = () => {
      soundFX.playPop();
      soundFX.vibrate(15);
      setActiveModal("closeout");
    };
    const handleNewTask = () => {
      soundFX.playPop();
      soundFX.vibrate(15);
      router.push("/tasks/new");
    };
    const handleNewExpense = () => {
      soundFX.playPop();
      soundFX.vibrate(15);
      router.push("/money/new");
    };
    const handleQuickWater = (e: Event) => {
      const custom = e as CustomEvent<{ amount?: number }>;
      handleQuickLogWater(custom.detail?.amount || 250);
    };
    const handleOpenWaterModal = () => {
      soundFX.playPop();
      soundFX.vibrate(15);
      router.push("/goals/water");
    };
    const handleOpenNewHabit = () => {
      soundFX.playPop();
      soundFX.vibrate(15);
      router.push("/goals/new");
    };

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        soundFX.playPop();
        setActiveModal(activeModal === "scratchpad" ? null : "scratchpad");
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    window.addEventListener("invictus:today-open-reflection", handleOpenReflection);
    window.addEventListener("invictus:tasks-new-task", handleNewTask);
    window.addEventListener("invictus:money-new-expense", handleNewExpense);
    window.addEventListener("invictus:quick-log-water", handleQuickWater);
    window.addEventListener("invictus:open-water-modal", handleOpenWaterModal);
    window.addEventListener("invictus:open-new-habit", handleOpenNewHabit);

    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
      window.removeEventListener("invictus:today-open-reflection", handleOpenReflection);
      window.removeEventListener("invictus:tasks-new-task", handleNewTask);
      window.removeEventListener("invictus:money-new-expense", handleNewExpense);
      window.removeEventListener("invictus:quick-log-water", handleQuickWater);
      window.removeEventListener("invictus:open-water-modal", handleOpenWaterModal);
      window.removeEventListener("invictus:open-new-habit", handleOpenNewHabit);
    };
  }, [activeModal, handleQuickLogWater, router, setActiveModal]);

  const currencySymbol = useMemo(() => {
    switch (currency) {
      case "USD":
        return "$";
      case "EUR":
        return "€";
      case "GBP":
        return "£";
      case "JPY":
        return "¥";
      default:
        return "₹";
    }
  }, [currency]);

  // Autonomous Streak Freeze Shield Notification
  useEffect(() => {
    if (
      streakFreeze?.autoShieldEvent?.shielded &&
      streakFreeze.autoShieldEvent.newlyFrozenDates?.length
    ) {
      const datesList = streakFreeze.autoShieldEvent.newlyFrozenDates.join(", ");
      const toastKey = `invictus_streak_shield_alert_${datesList}`;
      if (typeof window !== "undefined" && sessionStorage.getItem(toastKey)) return;
      if (typeof window !== "undefined") sessionStorage.setItem(toastKey, "true");

      try {
        soundFX.playCompleteChime();
        soundFX.playBotChirp("salute");
      } catch {}

      toast.custom(
        () => (
          <div className="bg-white dark:bg-[#24211E] p-4 rounded-[20px] shadow-[0_8px_24px_rgba(27,25,23,0.1)] flex items-center gap-3 w-full max-w-sm">
            <div className="size-9 rounded-full bg-[var(--pastel-mint)] flex items-center justify-center shrink-0">
              <Shield className="size-4 text-[#1B1917] stroke-[2]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[13px] text-[#1B1917] dark:text-[#FAF7F2]">
                  Streak Protected
                </span>
                <span className="bg-[var(--pastel-mint)] text-[#1B1917] font-medium text-[11px] px-2 py-0.5 rounded-full">
                  Saved
                </span>
              </div>
              <p className="text-[12px] text-[#6F6A62] dark:text-[#A39D94] leading-tight mt-0.5">
                Protected {datesList} ({streakFreeze.tokensAvailable}/2 tokens left)
              </p>
            </div>
          </div>
        ),
        { duration: 6000 }
      );
    }
  }, [streakFreeze]);

  // Date Navigation
  const currentDateObj = useMemo(() => {
    try {
      return parseISO(selectedDate);
    } catch {
      return new Date();
    }
  }, [selectedDate]);

  const isCurrentDayToday = checkIsToday(currentDateObj);

  // Habit metrics
  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const activeHabitIds = useMemo(
    () => new Set(activeHabits.map((h) => h.id)),
    [activeHabits]
  );
  const completedHabitLogs = useMemo(
    () => logs.filter((l) => activeHabitIds.has(l.habitId) && l.completed),
    [logs, activeHabitIds]
  );
  const totalHabitsCount = activeHabits.length;
  const completedHabitsCount = completedHabitLogs.length;
  const allHabitsConquered =
    totalHabitsCount > 0 && completedHabitsCount === totalHabitsCount;

  // Task metrics
  const todayTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (t.dueDate) {
        if (t.dueDate === selectedDate) return true;
        if (isCurrentDayToday && t.dueDate < selectedDate && t.status !== "completed")
          return true;
        return false;
      }
      if (isCurrentDayToday) {
        if (t.status !== "completed") return true;
        if (!t.completedAt || t.completedAt.startsWith(selectedDate)) return true;
      }
      return false;
    });
  }, [tasks, selectedDate, isCurrentDayToday]);

  const completedTasksCount = useMemo(
    () => todayTasks.filter((t) => t.status === "completed").length,
    [todayTasks]
  );
  const totalTasksCount = todayTasks.length;
  const totalItemsCount = totalHabitsCount + totalTasksCount;
  const completedItemsCount = completedHabitsCount + completedTasksCount;

  const completionPercent = useMemo(() => {
    if (totalItemsCount === 0) return 100;
    return Math.min(100, Math.round((completedItemsCount / totalItemsCount) * 100));
  }, [completedItemsCount, totalItemsCount]);

  // Trigger confetti when hitting 100% completion during active session
  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      previousConqueredRef.current = allHabitsConquered;
      return;
    }

    const celebrationKey = `invictus_celebrated_${selectedDate}`;
    const alreadyCelebrated =
      typeof window !== "undefined" &&
      sessionStorage.getItem(celebrationKey) === "true";

    if (allHabitsConquered && !previousConqueredRef.current && !alreadyCelebrated) {
      if (typeof window !== "undefined") {
        sessionStorage.setItem(celebrationKey, "true");
      }
      setShowConfetti(true);
      strobiToast.habits("All daily habits conquered! 🏆", {
        quip: "Gladiator mindset! Streak blazing 🔥",
      });
    }
    previousConqueredRef.current = allHabitsConquered;
  }, [allHabitsConquered, selectedDate]);

  // Streak days max
  const streakDays = useMemo(() => {
    return Object.values(streaks).reduce(
      (max: number, s: StreakEntry | undefined) =>
        Math.max(max, s?.currentStreak || 0),
      0
    );
  }, [streaks]);

  // Money & Safe-to-Spend metrics
  const todayTransactions = useMemo(
    () => transactions.filter((t) => t.date === selectedDate),
    [transactions, selectedDate]
  );
  const spentToday = useMemo(
    () =>
      todayTransactions
        .filter((t) => t.type === "expense")
        .reduce((acc, t) => acc + (t.amount || 0), 0),
    [todayTransactions]
  );

  const localUpiBudget =
    typeof window !== "undefined"
      ? Number(localStorage.getItem("invictus_monthly_upi_budget"))
      : 0;
  const localCashBudget =
    typeof window !== "undefined"
      ? Number(localStorage.getItem("invictus_monthly_cash_budget"))
      : 0;

  const baseUpiBudget =
    cloudBudgetPrefs?.upiBudget && cloudBudgetPrefs.upiBudget > 0
      ? cloudBudgetPrefs.upiBudget
      : localUpiBudget > 0
      ? localUpiBudget
      : 8000;

  const baseCashBudget =
    cloudBudgetPrefs?.cashBudget !== undefined && cloudBudgetPrefs.cashBudget > 0
      ? cloudBudgetPrefs.cashBudget
      : localCashBudget > 0
      ? localCashBudget
      : 2000;

  const enableRollover =
    cloudBudgetPrefs?.enableRollover ??
    (typeof window !== "undefined"
      ? localStorage.getItem("invictus_budget_rollover_enabled") === "true"
      : false);

  const budgetStats = useMemo(() => {
    const currentMonthKey = format(currentDateObj, "yyyy-MM");
    return computeMonthlyBudgetStats({
      transactions,
      categories,
      targetMonthKey: currentMonthKey,
      baseUpiBudget,
      baseCashBudget,
      enableRollover,
      currencySymbol,
    });
  }, [
    transactions,
    categories,
    currentDateObj,
    baseUpiBudget,
    baseCashBudget,
    enableRollover,
    currencySymbol,
  ]);

  // Bi-Directional Native Android Ambient Quick-Log Sync
  useSyncNativeQuickLogs(budgetStats.dailySafeToSpend);

  // Derived Daily Conquest Telemetry
  const conquestMetrics = useMemo(() => {
    return computeDailyConquestScore({
      completedHabitsCount,
      totalHabitsCount,
      spentToday,
      dailySafeToSpend: budgetStats.dailySafeToSpend,
      currencySymbol,
    });
  }, [
    completedHabitsCount,
    totalHabitsCount,
    spentToday,
    budgetStats.dailySafeToSpend,
    currencySymbol,
  ]);

  const handleAddExpenseFromNote = async (
    amount: number,
    categoryId: string,
    note: string
  ) => {
    const cat = categories.find((c) => c.id === categoryId);
    const label = note.trim() || cat?.name || "Expense";
    try {
      await addTransactionMutation.mutateAsync({
        amount,
        type: "expense",
        categoryId:
          categoryId ||
          categories.find((c) => c.type === "expense")?.id ||
          "cat-food",
        date: selectedDate,
        paymentMethod: "upi",
        note: note.trim() || "Quick expense",
        isRecurring: false,
      });
      strobiToast.money(
        `Recorded ${currencySymbol}${amount.toLocaleString()} for ${label}! 💰`,
        {
          quip: "Disciplined spend! Wallet in check 💰",
        }
      );
    } catch {
      strobiToast.error(`Could not record ${currencySymbol}${amount} for ${label}`);
    }
  };

  // Mood and Notes State
  const [currentMood, setCurrentMood] = useState<string>(moodLog?.mood || "good");
  const [reflectionNote, setReflectionNote] = useState<string>(moodLog?.note || "");
  const [isSavingMood, setIsSavingMood] = useState(false);

  useEffect(() => {
    if (moodLog) {
      setCurrentMood(moodLog.mood || "good");
      setReflectionNote(moodLog.note || "");
    }
  }, [moodLog]);

  const handleSaveMood = async (newMood?: string) => {
    const targetMood = newMood || currentMood;
    setIsSavingMood(true);
    try {
      await saveMoodMutation.mutateAsync({
        date: selectedDate,
        mood: targetMood,
        energy: 4,
        note: reflectionNote.trim(),
      });
      strobiToast.today("Mindset reflection saved! 🧠", {
        quip: "Introspection builds unshakeable clarity.",
      });
    } catch {
      strobiToast.error("Could not save reflection.");
    } finally {
      setIsSavingMood(false);
    }
  };

  // Tomorrow pending tasks preview for night closeout
  const tomorrowDateStr = useMemo(
    () => format(addDays(currentDateObj, 1), "yyyy-MM-dd"),
    [currentDateObj]
  );
  const tomorrowPendingTasksCount = useMemo(() => {
    return tasks.filter(
      (t) => t.dueDate === tomorrowDateStr && t.status !== "completed"
    ).length;
  }, [tasks, tomorrowDateStr]);

  const remainingSafeToSpend = Math.round(
    budgetStats.dailySafeToSpend - spentToday
  );
  const isEmptyToday = totalHabitsCount === 0 && todayTasks.length === 0;

  const strobiState: StrobiState =
    allHabitsConquered && totalHabitsCount > 0
      ? "celebrate"
      : streakDays >= 3
      ? "fire"
      : new Date().getHours() >= 23 || new Date().getHours() < 5
      ? "sleep"
      : "idle";

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-gold)] text-[#1B1917] select-none pb-28 lg:pb-12 transition-colors">
      {/* Milestone Confetti Celebration */}
      <ConfettiCelebration
        active={showConfetti}
        onComplete={() => setShowConfetti(false)}
      />

      {/* ================= CLEAN STITCH TOP UTILITY BAR ================= */}
      <header className="w-full max-w-[1040px] mx-auto px-5 sm:px-8 pt-4 pb-2 flex items-center justify-between lg:justify-end gap-2.5">
        {/* Mobile left Strobi pill */}
        <button
          type="button"
          onClick={() => {
            soundFX.playPop();
            router.push("/profile");
          }}
          aria-label="Open profile"
          className="lg:hidden size-10 rounded-full bg-white flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer overflow-hidden"
        >
          <StrobiCompanion
            size={28}
            state={strobiState}
            streakDays={streakDays}
            gear="gladiator"
            variant="minimal"
            interactive={false}
          />
        </button>

        {/* Desktop Search Pill */}
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined") {
              window.dispatchEvent(
                new CustomEvent("invictus:open-command-palette")
              );
            }
          }}
          className="hidden lg:inline-flex items-center gap-2 h-10 px-4 rounded-full bg-white text-[#1B1917] font-mono text-[12px] font-medium hover:opacity-90 active:scale-95 transition-all cursor-pointer"
        >
          <Search className="size-3.5 text-[#57524C]" />
          <span>⌘K Search</span>
        </button>

        {/* Overflow Quick Menu Button (always 1 tap away, even on an empty day) */}
        <button
          type="button"
          aria-label="Open quick menu"
          onClick={() => {
            soundFX.playPop();
            setIsMenuOpen(true);
          }}
          className="size-10 rounded-full bg-white text-[#1B1917] flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
        >
          <MoreHorizontal className="size-5 stroke-[2.2]" />
        </button>
      </header>

      {/* ================= MAIN BREATHABLE CONTENT ================= */}
      <main className="w-full max-w-[1040px] mx-auto px-5 sm:px-8 py-3 flex flex-col gap-7">
        {/* Hero Header */}
        <section className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-heading text-[48px] sm:text-[54px] leading-[0.95] tracking-[-0.02em] text-[#1B1917]">
              Today
            </h1>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setIsWeekSheetOpen(true);
              }}
              className="inline-flex items-center gap-1.5 text-[14.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] w-fit cursor-pointer"
            >
              <span className="size-2 rounded-full bg-[#1B1917] shrink-0" />
              <span>{format(currentDateObj, "d MMM · EEEE")}</span>
              <ChevronDown className="size-4" />
            </button>
          </div>

          <div className="rotate-6 shrink-0">
            <StrobiCompanion
              size={72}
              state={strobiState}
              streakDays={streakDays}
              gear="gladiator"
              title="Strobi — Tap for a daily nudge"
            />
          </div>
        </section>

        {/* 3-Up (Laptop) / 2-Up (Mobile) Lively Sticker Cards */}
        <section
          aria-label="Today snapshot"
          className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 pt-1"
        >
          {/* Card 1: Safe Today (Mint) -> routes to /money/allowance */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/money/allowance");
            }}
            className="relative rounded-[24px] bg-[var(--pastel-mint)] p-4 sm:p-5 text-left flex flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            <span
              className="absolute -top-3.5 -right-1.5 rotate-6 pointer-events-none"
              aria-hidden="true"
            >
              <svg width="46" height="46" viewBox="0 0 64 64" fill="none">
                <circle cx="32" cy="32" r="24" fill="#FFFFFF" />
                <circle cx="32" cy="32" r="19" fill="#E6BA62" />
                <text
                  x="32"
                  y="39"
                  textAnchor="middle"
                  fontFamily="Anton, sans-serif"
                  fontSize="22"
                  fill="#1B1917"
                >
                  {currencySymbol}
                </text>
              </svg>
            </span>
            <div className="pr-7">
              <p className="text-[16px] font-semibold text-[#1B1917] leading-tight">
                Safe today
              </p>
              <p className="text-[12.5px] text-[#1B1917]/70 mt-0.5">
                {currencySymbol}
                {Math.round(spentToday)} spent
              </p>
            </div>
            <div className="flex flex-col gap-0.5">
              <p className="font-heading text-[34px] sm:text-[38px] text-[#1B1917] tabular-nums leading-none">
                {currencySymbol}
                {remainingSafeToSpend}
              </p>
              <span className="text-[12.5px] text-[#1B1917]/70">
                on daily pace
              </span>
            </div>
          </button>

          {/* Card 2: Daily Progress (Desktop Only — Mobile shows Streak in slot 2) */}
          <div className="hidden lg:flex relative rounded-[24px] bg-white p-5 flex-col justify-between gap-4">
            <span
              className="absolute -top-3.5 -right-1.5 rotate-6 pointer-events-none"
              aria-hidden="true"
            >
              <svg width="46" height="46" viewBox="0 0 64 64" fill="none">
                <circle cx="32" cy="32" r="24" fill="#FFFFFF" />
                <circle
                  cx="32"
                  cy="32"
                  r="14"
                  fill="#F3D87B"
                  stroke="#1B1917"
                  strokeWidth="2"
                />
                <path
                  d="M32 12V15M32 49V52M12 32H15M49 32H52M18 18L20.5 20.5M43.5 43.5L46 46M46 18L43.5 20.5M20.5 43.5L18 46"
                  stroke="#1B1917"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <div className="pr-7">
              <p className="text-[16px] font-semibold text-[#1B1917] leading-tight">
                Daily progress
              </p>
              <p className="text-[12.5px] text-[#1B1917]/70 mt-0.5">
                {completedItemsCount} of {totalItemsCount} done today
              </p>
            </div>
            <div className="flex flex-col gap-0.5">
              <p className="font-heading text-[38px] text-[#1B1917] tabular-nums leading-none">
                {totalItemsCount === 0 ? "100%" : `${completionPercent}%`}
              </p>
              <span className="text-[12.5px] text-[#1B1917]/70">
                {totalItemsCount === 0
                  ? "ready to start"
                  : allHabitsConquered
                  ? "all done!"
                  : "keep going"}
              </span>
            </div>
          </div>

          {/* Card 3: Streak (White on mobile, Sky on laptop) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setIsCloseoutDrawerOpen(true);
            }}
            className="relative rounded-[24px] bg-white lg:bg-[var(--pastel-sky)] p-4 sm:p-5 text-left flex flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            <span
              className="absolute -top-3.5 -right-1.5 rotate-6 pointer-events-none"
              aria-hidden="true"
            >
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
              <p className="text-[16px] font-semibold text-[#1B1917] leading-tight">
                Streak
              </p>
              <p className="text-[12.5px] text-[#1B1917]/70 mt-0.5">
                <span className="lg:hidden">
                  {completedItemsCount} of {totalItemsCount} done
                </span>
                <span className="hidden lg:inline">
                  {streakFreeze.tokensAvailable || 0}/2 savers · Tap to wrap up
                </span>
              </p>
            </div>
            <div className="flex flex-col gap-0.5">
              <p className="font-heading text-[34px] sm:text-[38px] text-[#1B1917] tabular-nums leading-none">
                {streakDays}d
              </p>
              <span className="text-[12.5px] text-[#1B1917]/70">
                <span className="lg:hidden">
                  {streakFreeze.tokensAvailable || 0}/2 savers left
                </span>
                <span className="hidden lg:inline">evening closeout</span>
              </span>
            </div>
          </button>
        </section>

        {/* ================= EMPTY STATE (STITCH EXACT) OR LIVE AGENDA ================= */}
        {isEmptyToday ? (
          <section className="flex-1 flex flex-col items-center justify-center text-center py-10 sm:py-16 gap-5">
            {/* Overlapping 3-Sticker Trio */}
            <div className="flex items-center justify-center gap-1.5">
              <span className="size-14 rounded-[18px] bg-white ring-[4px] ring-white sticker-cut flex items-center justify-center -rotate-6 translate-y-1">
                <Sun className="size-6 text-[#1B1917] stroke-[2]" />
              </span>
              <span className="relative z-10 size-16 rounded-[20px] bg-[var(--pastel-coral)] ring-[4px] ring-white sticker-cut flex items-center justify-center -translate-y-1">
                <ListChecks className="size-7 text-[#1B1917] stroke-[2]" />
              </span>
              <span className="size-14 rounded-[18px] bg-[var(--pastel-sky)] ring-[4px] ring-white sticker-cut flex items-center justify-center rotate-6 translate-y-1">
                <Dumbbell className="size-6 text-[#1B1917] stroke-[2]" />
              </span>
            </div>

            <div className="space-y-1.5 max-w-sm">
              <h2 className="font-heading text-[40px] sm:text-[46px] leading-[0.98] tracking-[-0.02em] text-[#1B1917]">
                Nothing here yet.
              </h2>
              <p className="text-[15px] text-[#1B1917]/75">
                Add a task or habit and check it off as you go.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 w-full max-w-xs sm:max-w-none pt-1">
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  router.push("/tasks/new");
                }}
                className="h-13 sm:h-12 px-7 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <Plus className="size-4.5 stroke-[2.2]" />
                <span>New task</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  router.push("/goals/new");
                }}
                className="h-13 sm:h-12 px-7 rounded-full bg-white text-[#1B1917] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <Repeat className="size-4 stroke-[2.2]" />
                <span>New habit</span>
              </button>
            </div>
          </section>
        ) : (
          <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 lg:gap-7 items-start">
            {/* LEFT / MAIN: Today's Routines & Tasks */}
            <section
              aria-label="Today routines and tasks"
              className="w-full lg:col-span-7 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-[22px] sm:text-[24px] leading-tight text-[#1B1917]">
                  Today&apos;s routines &amp; tasks
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    router.push("/goals/new");
                  }}
                  className="h-9 px-3.5 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[12.5px] font-semibold inline-flex items-center gap-1 transition-transform active:scale-95 cursor-pointer"
                >
                  <Plus className="size-3.5 stroke-[2.5]" />
                  <span>Add</span>
                </button>
              </div>

              <div className="flex flex-col gap-2.5">
                {[
                  ...todayTasks
                    .filter((t) => t.status !== "completed")
                    .map((t) => ({ kind: "task" as const, data: t, done: false })),
                  ...habits
                    .filter((h) => !logs.some((l) => l.habitId === h.id && l.completed))
                    .map((h) => ({ kind: "habit" as const, data: h, done: false })),
                  ...habits
                    .filter((h) => logs.some((l) => l.habitId === h.id && l.completed))
                    .map((h) => ({ kind: "habit" as const, data: h, done: true })),
                  ...todayTasks
                    .filter((t) => t.status === "completed")
                    .map((t) => ({ kind: "task" as const, data: t, done: true })),
                ].map((entry, idx) => {
                  if (entry.kind === "task") {
                    const task = entry.data;
                    const isDone = entry.done;
                    const pLabel = (task.priority || "p2").toUpperCase();
                    return (
                      <button
                        key={`task-${task.id}`}
                        type="button"
                        onClick={() => {
                          soundFX.playPop();
                          soundFX.vibrate(14);
                          updateTaskMutation.mutate({
                            id: task.id,
                            updates: { status: isDone ? "todo" : "completed" },
                          });
                        }}
                        className={cn(
                          "w-full rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer",
                          isDone ? "bg-white/75" : "bg-white hover:bg-white/95"
                        )}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span
                            className={cn(
                              "size-6 rounded-full flex items-center justify-center shrink-0 transition-colors",
                              isDone
                                ? "bg-[#1B1917] text-[#FAF7F2]"
                                : "border-2 border-[#1B1917]/30 bg-transparent"
                            )}
                          >
                            {isDone && <Check className="size-3.5 stroke-[2.8]" />}
                          </span>
                          <span className="min-w-0">
                            <span
                              className={cn(
                                "block text-[15.5px] font-semibold leading-tight truncate",
                                isDone
                                  ? "text-[#57524C] line-through"
                                  : "text-[#1B1917]"
                              )}
                            >
                              {task.title}
                            </span>
                            <span className="block text-[12.5px] text-[#57524C] leading-tight mt-0.5 truncate">
                              Task · Priority {pLabel} ·{" "}
                              {isDone ? "Done" : "Due today"}
                            </span>
                          </span>
                        </span>
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[12px] font-semibold shrink-0",
                            isDone
                              ? "bg-[#EFECE6] text-[#57524C]"
                              : pLabel === "P1"
                              ? "bg-[var(--pastel-coral)] text-[#1B1917]"
                              : "bg-[var(--pastel-butter)] text-[#1B1917]"
                          )}
                        >
                          {isDone ? "Done" : pLabel}
                        </span>
                      </button>
                    );
                  }

                  const habit = entry.data;
                  const isDone = entry.done;
                  const streakCount = streaks[habit.id]?.currentStreak || 0;
                  const badgeTone =
                    idx % 2 === 0
                      ? "bg-[var(--pastel-sky)]"
                      : "bg-[var(--pastel-mint)]";

                  return (
                    <button
                      key={`habit-${habit.id}`}
                      type="button"
                      onClick={() => {
                        soundFX.playPop();
                        soundFX.vibrate(14);
                        toggleHabitMutation.mutate({
                          habitId: habit.id,
                          date: selectedDate,
                          completed: !isDone,
                        });
                      }}
                      className={cn(
                        "w-full rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer",
                        isDone ? "bg-white/75" : "bg-white hover:bg-white/95"
                      )}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            "size-6 rounded-full flex items-center justify-center shrink-0 transition-colors",
                            isDone
                              ? "bg-[#1B1917] text-[#FAF7F2]"
                              : "border-2 border-[#1B1917]/30 bg-transparent"
                          )}
                        >
                          {isDone && <Check className="size-3.5 stroke-[2.8]" />}
                        </span>
                        <span className="min-w-0">
                          <span
                            className={cn(
                              "block text-[15.5px] font-semibold leading-tight truncate",
                              isDone
                                ? "text-[#57524C] line-through"
                                : "text-[#1B1917]"
                            )}
                          >
                            {habit.title}
                          </span>
                          <span className="block text-[12.5px] text-[#57524C] leading-tight mt-0.5 truncate">
                            Habit · {habit.reminderTime || "Daily"} ·{" "}
                            {isDone ? "Done" : "Daily"}
                          </span>
                        </span>
                      </span>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full font-mono text-[12px] font-medium tabular-nums shrink-0",
                          isDone
                            ? "bg-[#EFECE6] text-[#57524C]"
                            : `${badgeTone} text-[#1B1917]`
                        )}
                      >
                        {streakCount > 0 ? `${streakCount}d` : "Today"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* RIGHT / BOTTOM: Today's Activity Strip (no quick tools bar in any state) */}
            <section
              aria-label="Today activity"
              className="w-full lg:col-span-5 flex flex-col gap-3"
            >
              <h2 className="font-heading text-[22px] sm:text-[24px] leading-tight text-[#1B1917]">
                Today&apos;s activity
              </h2>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    router.push("/goals/gym");
                  }}
                  className="w-full rounded-[20px] bg-white p-3.5 flex items-center justify-between gap-3 text-left transition-transform active:scale-[0.99] cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="size-9 rounded-full bg-[var(--pastel-gold)] flex items-center justify-center shrink-0">
                      <Dumbbell className="size-4.5 text-[#1B1917] stroke-[2.1]" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold text-[#1B1917] leading-tight truncate">
                        Gym &amp; training
                      </span>
                      <span className="block text-[12.5px] text-[#57524C] leading-tight mt-0.5">
                        View today&apos;s workout
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="size-4.5 text-[#57524C] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    router.push("/goals/water");
                  }}
                  className="w-full rounded-[20px] bg-white p-3.5 flex items-center justify-between gap-3 text-left transition-transform active:scale-[0.99] cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="size-9 rounded-full bg-[var(--pastel-sky)] flex items-center justify-center shrink-0">
                      <Utensils className="size-4.5 text-[#1B1917] stroke-[2.1]" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold text-[#1B1917] leading-tight truncate">
                        Water &amp; meals
                      </span>
                      <span className="block text-[12.5px] text-[#57524C] leading-tight mt-0.5">
                        {waterAmount} / {waterTarget} ml logged
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="size-4.5 text-[#57524C] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    router.push("/money");
                  }}
                  className="w-full rounded-[20px] bg-white p-3.5 flex items-center justify-between gap-3 text-left transition-transform active:scale-[0.99] cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="size-9 rounded-full bg-[var(--pastel-mint)] flex items-center justify-center shrink-0">
                      <Wallet className="size-4.5 text-[#1B1917] stroke-[2.1]" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold text-[#1B1917] leading-tight truncate">
                        Spent today
                      </span>
                      <span className="block text-[12.5px] text-[#57524C] leading-tight mt-0.5">
                        Tap to view ledger
                      </span>
                    </span>
                  </span>
                  <span className="font-mono text-[13px] font-medium text-[#1B1917] tabular-nums shrink-0">
                    {spentToday > 0
                      ? `-${currencySymbol}${Math.round(spentToday)}`
                      : `${currencySymbol}0`}
                  </span>
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* ================= L2/L3 DRAWERS & BOTTOM SHEETS ================= */}

      {/* 0. Quick Menu Sheet (⋯ button — always 1 tap away even on an empty day) */}
      <BottomSheet
        open={isMenuOpen}
        onOpenChange={setIsMenuOpen}
        title="Quick menu"
      >
        <div className="flex flex-col gap-1.5 py-1">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setActiveModal("scratchpad");
            }}
            className="w-full rounded-[20px] bg-white dark:bg-[#24211E] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F2EC] dark:hover:bg-[#2E2A26] active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="size-10 rounded-[14px] bg-[var(--pastel-butter)] flex items-center justify-center text-[#1B1917] shrink-0">
                <FileText className="size-4.5 stroke-[2]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-[#1B1917] dark:text-[#FAF7F2] leading-tight">
                  Desk Notes
                </span>
                <span className="block text-[12.5px] text-[#6F6A62] dark:text-[#A39D94] leading-tight mt-0.5">
                  Sticky scratchpad · ⌘J
                </span>
              </span>
            </span>
            <ChevronRight className="size-4 text-[#A39D94] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setActiveModal("closeout");
            }}
            className="w-full rounded-[20px] bg-white dark:bg-[#24211E] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F2EC] dark:hover:bg-[#2E2A26] active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="size-10 rounded-[14px] bg-[var(--pastel-lavender)] flex items-center justify-center text-[#1B1917] shrink-0">
                <Moon className="size-4.5 stroke-[2]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-[#1B1917] dark:text-[#FAF7F2] leading-tight">
                  Night Closeout
                </span>
                <span className="block text-[12.5px] text-[#6F6A62] dark:text-[#A39D94] leading-tight mt-0.5">
                  Wrap up &amp; reflect on today
                </span>
              </span>
            </span>
            <ChevronRight className="size-4 text-[#A39D94] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setActiveModal(null);
              router.push("/money/allowance");
            }}
            className="w-full rounded-[20px] bg-white dark:bg-[#24211E] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F2EC] dark:hover:bg-[#2E2A26] active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="size-10 rounded-[14px] bg-[var(--pastel-mint)] flex items-center justify-center text-[#1B1917] shrink-0">
                <SlidersHorizontal className="size-4.5 stroke-[2]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-[#1B1917] dark:text-[#FAF7F2] leading-tight">
                  Daily Limit
                </span>
                <span className="block text-[12.5px] text-[#6F6A62] dark:text-[#A39D94] leading-tight mt-0.5">
                  Adjust spending allowance
                </span>
              </span>
            </span>
            <ChevronRight className="size-4 text-[#A39D94] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setActiveModal(null);
              router.push("/goals/water");
            }}
            className="w-full rounded-[20px] bg-white dark:bg-[#24211E] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F2EC] dark:hover:bg-[#2E2A26] active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="size-10 rounded-[14px] bg-[var(--pastel-sky)] flex items-center justify-center text-[#1B1917] shrink-0">
                <Droplet className="size-4.5 stroke-[2]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-[#1B1917] dark:text-[#FAF7F2] leading-tight">
                  Water Tracker
                </span>
                <span className="block text-[12.5px] text-[#6F6A62] dark:text-[#A39D94] leading-tight mt-0.5">
                  {waterAmount} / {waterTarget} ml today
                </span>
              </span>
            </span>
            <ChevronRight className="size-4 text-[#A39D94] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setActiveModal("week-picker");
            }}
            className="w-full rounded-[20px] bg-white dark:bg-[#24211E] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F2EC] dark:hover:bg-[#2E2A26] active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="size-10 rounded-[14px] bg-[var(--pastel-coral)] flex items-center justify-center text-[#1B1917] shrink-0">
                <Calendar className="size-4.5 stroke-[2]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-[#1B1917] dark:text-[#FAF7F2] leading-tight">
                  Pick a day
                </span>
                <span className="block text-[12.5px] text-[#6F6A62] dark:text-[#A39D94] leading-tight mt-0.5">
                  Viewing {format(currentDateObj, "d MMM · EEEE")}
                </span>
              </span>
            </span>
            <ChevronRight className="size-4 text-[#A39D94] shrink-0" />
          </button>
        </div>
      </BottomSheet>

      {/* 1. Pick a Day Bottom Sheet */}
      <BottomSheet
        open={isWeekSheetOpen}
        onOpenChange={setIsWeekSheetOpen}
        title="Pick a day"
      >
        <div className="grid grid-cols-7 gap-1.5 text-center py-2">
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
                    : "text-[#57524C] hover:bg-[#EFECE6]"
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
      </BottomSheet>

      {/* 2. On-Demand Slide-Over Desk Notes Drawer */}
      <RetroStickyScratchpadDrawer
        open={isScratchpadDrawerOpen}
        onOpenChange={setIsScratchpadDrawerOpen}
        categories={categories}
        habits={habits}
        onConvertToTask={(task) => {
          createTaskMutation.mutate({
            title: task.title,
            priority: task.priority || "p2",
            status: "todo",
            dueDate: task.date || selectedDate,
            projectTag: task.category || "Quick Thought",
            subtasks: [],
          });
        }}
        onConvertToExpense={(expense) => {
          handleAddExpenseFromNote(
            expense.amount,
            expense.categoryId || "",
            expense.note
          );
        }}
        onConvertToHabit={(habit) => {
          const targetDate = habit.date || selectedDate;
          if (
            /water|hydrate|hydration/i.test(habit.title) ||
            habit.unit === "ml" ||
            habit.unit === "l"
          ) {
            const ml = habit.value
              ? habit.unit === "l"
                ? habit.value * 1000
                : habit.value
              : 250;
            handleQuickLogWater(ml);
            return;
          }
          let matchedHabit = habits.find((item) => item.id === habit.habitId);
          if (!matchedHabit && habit.title) {
            const lower = habit.title.toLowerCase();
            matchedHabit = habits.find(
              (item) =>
                item.title.toLowerCase().includes(lower) ||
                lower.includes(item.title.toLowerCase())
            );
          }
          if (matchedHabit) {
            toggleHabitMutation.mutate({
              habitId: matchedHabit.id,
              date: targetDate,
              completed: true,
              countLogged: habit.value || 1,
              note: habit.title,
            });
            soundFX.playCompleteChime();
            strobiToast.today(`Completed "${matchedHabit.title}"`, {
              description: `Recorded for ${targetDate}`,
            });
          } else {
            soundFX.playCompleteChime();
            strobiToast.today(`Completed "${habit.title}"`, {
              description: `Activity recorded on ${targetDate}`,
            });
          }
        }}
        onBatchConvert={(batchTasks, batchExpenses, batchHabits) => {
          batchTasks.forEach((t) => {
            createTaskMutation.mutate({
              title: t.title,
              priority: t.priority || "p2",
              status: "todo",
              dueDate: t.date || selectedDate,
              projectTag: t.category || "Quick Thought",
              subtasks: [],
            });
          });
          batchExpenses.forEach((e) => {
            handleAddExpenseFromNote(e.amount, e.categoryId || "", e.note);
          });
          batchHabits?.forEach((h) => {
            const targetDate = h.date || selectedDate;
            if (
              /water|hydrate|hydration/i.test(h.title) ||
              h.unit === "ml" ||
              h.unit === "l"
            ) {
              const ml = h.value
                ? h.unit === "l"
                  ? h.value * 1000
                  : h.value
                : 250;
              handleQuickLogWater(ml);
              return;
            }
            let matchedHabit = habits.find((item) => item.id === h.habitId);
            if (!matchedHabit && h.title) {
              const lower = h.title.toLowerCase();
              matchedHabit = habits.find(
                (item) =>
                  item.title.toLowerCase().includes(lower) ||
                  lower.includes(item.title.toLowerCase())
              );
            }
            if (matchedHabit) {
              toggleHabitMutation.mutate({
                habitId: matchedHabit.id,
                date: targetDate,
                completed: true,
                countLogged: h.value || 1,
                note: h.title,
              });
            }
          });
        }}
      />

      {/* 3. Contextual Evening Closeout Drawer */}
      <EveningCloseoutDrawer
        open={isCloseoutDrawerOpen}
        onOpenChange={setIsCloseoutDrawerOpen}
        metrics={conquestMetrics}
        selectedDate={selectedDate}
        isToday={isCurrentDayToday}
        onSealComplete={() => setShowConfetti(true)}
        tomorrowPendingTasksCount={tomorrowPendingTasksCount}
        tomorrowSafeToSpend={budgetStats.dailySafeToSpend}
        currencySymbol={currencySymbol}
        currentMood={currentMood}
        reflectionNote={reflectionNote}
        onChangeNote={setReflectionNote}
        onSaveMood={handleSaveMood}
        isSavingMood={isSavingMood}
      />
    </div>
  );
}

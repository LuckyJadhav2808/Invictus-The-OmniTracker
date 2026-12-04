"use client";

import { useEffect, useMemo, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { LocalNotifications } from "@capacitor/local-notifications";
import { useCategories, useTransactions, useSavingsGoals, useBudgetPreferences, useBulkAddTransactions, useAddCategory } from "@/lib/queries/money";
import { useHabits, useHabitLogs, useStreaks } from "@/lib/queries/goals";
import { useAuth } from "@/components/shared/AuthProvider";
import { useWidgetSync } from "@/lib/hooks/useWidgetSync";
import { useLiveActivityStore } from "@/store/live-activity-store";
import { computeMonthlyBudgetStats, computeDailyBudgetStats } from "@/lib/utils/budget-rollover";
import { autoScanTodayBankSms } from "@/lib/sms/sms-sync-service";
import { initNotificationTransactionListener, replayCachedNotifications } from "@/lib/sms/notification-listener-service";
import { categorizeMerchants } from "@/lib/sms/constrained-categorizer";
import { toast } from "sonner";
import { format } from "date-fns";

export function OmniWidgetSync() {
  const { user } = useAuth();
  const { syncToWidget } = useWidgetSync();
  const todayStr = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
  const currentMonthKey = useMemo(() => format(new Date(), "yyyy-MM"), []);

  // Database Queries (MongoDB & Offline Cache)
  const { data: cloudBudgetPrefs } = useBudgetPreferences();
  const { data: categories = [] } = useCategories();
  const { data: transactions = [] } = useTransactions();
  const { data: savingsGoals = [] } = useSavingsGoals();
  const { data: habits = [] } = useHabits();
  const { data: logs = [] } = useHabitLogs(todayStr);
  const { data: streaks = {} } = useStreaks();
  const bulkAddMutation = useBulkAddTransactions();
  const addCategoryMutation = useAddCategory();

  const latestSyncContextRef = useRef({ categories, transactions });
  latestSyncContextRef.current = { categories, transactions };

  // Read User Preferences (Authoritative User Database with LocalStorage Fallback)
  const baseUpiBudget = useMemo(() => {
    if (cloudBudgetPrefs?.upiBudget !== undefined && cloudBudgetPrefs.upiBudget > 0) {
      return cloudBudgetPrefs.upiBudget;
    }
    if (typeof window === "undefined") return 9000;
    try {
      const savedUpi = localStorage.getItem("invictus_monthly_upi_budget");
      if (savedUpi !== null && !isNaN(Number(savedUpi)) && Number(savedUpi) >= 0) {
        return Number(savedUpi);
      }
      const legacySaved = localStorage.getItem("invictus_monthly_budget_target");
      if (legacySaved !== null && !isNaN(Number(legacySaved)) && Number(legacySaved) >= 0) {
        return Number(legacySaved);
      }
    } catch {}
    return 9000;
  }, [cloudBudgetPrefs]);

  const baseCashBudget = useMemo(() => {
    if (cloudBudgetPrefs?.cashBudget !== undefined && cloudBudgetPrefs.cashBudget >= 0) {
      return cloudBudgetPrefs.cashBudget;
    }
    if (typeof window === "undefined") return 0;
    try {
      const savedCash = localStorage.getItem("invictus_monthly_cash_budget");
      if (savedCash !== null && !isNaN(Number(savedCash)) && Number(savedCash) >= 0) {
        return Number(savedCash);
      }
    } catch {}
    return 0;
  }, [cloudBudgetPrefs]);

  const enableRollover = useMemo(() => {
    if (cloudBudgetPrefs?.enableRollover !== undefined) {
      return cloudBudgetPrefs.enableRollover;
    }
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem("invictus_budget_rollover_enabled");
      if (saved !== null) return saved === "true";
    } catch {}
    return false;
  }, [cloudBudgetPrefs]);

  const customDailyBudget = useMemo(() => {
    if (cloudBudgetPrefs?.customDailyBudget !== undefined && cloudBudgetPrefs.customDailyBudget !== null && cloudBudgetPrefs.customDailyBudget > 0) {
      return cloudBudgetPrefs.customDailyBudget;
    }
    if (typeof window === "undefined") return null;
    try {
      const saved = localStorage.getItem("invictus_custom_daily_budget");
      if (saved !== null && !isNaN(Number(saved)) && Number(saved) > 0) {
        return Number(saved);
      }
    } catch {}
    return null;
  }, [cloudBudgetPrefs]);

  const currencySymbol = useMemo(() => {
    let cur = "INR";
    if (typeof window !== "undefined") {
      try {
        const isGuest = localStorage.getItem("invictus_guest_mode") === "true";
        if (isGuest) {
          const profileStr = localStorage.getItem("invictus_user_profile");
          if (profileStr) {
            const p = JSON.parse(profileStr);
            if (p.currency) cur = p.currency;
          }
        } else if (user?.currency) {
          cur = user.currency;
        }
      } catch {}
    }
    switch (cur) {
      case "USD": return "$";
      case "EUR": return "€";
      case "GBP": return "£";
      case "JPY": return "¥";
      default: return "₹";
    }
  }, [user]);

  // Compute Money Budget Stats
  const budgetStats = useMemo(() => {
    return computeMonthlyBudgetStats({
      transactions,
      categories,
      targetMonthKey: currentMonthKey,
      baseUpiBudget,
      baseCashBudget,
      enableRollover,
      currencySymbol,
    });
  }, [transactions, categories, currentMonthKey, baseUpiBudget, baseCashBudget, enableRollover, currencySymbol]);

  // Compute Daily Budget Stats
  const dailyStats = useMemo(() => {
    return computeDailyBudgetStats({
      transactions,
      monthlyStats: budgetStats,
      customDailyBudget,
    });
  }, [transactions, budgetStats, customDailyBudget]);

  // Compute Habit Checklist for Widget
  const habitsList = useMemo(() => {
    return habits.slice(0, 3).map((h) => {
      const isDone = logs.some((l) => l.habitId === h.id && l.completed);
      const streak = streaks[h.id]?.currentStreak || 0;
      return {
        id: h.id,
        title: h.title,
        completed: isDone,
        streak,
      };
    });
  }, [habits, logs, streaks]);

  const habitsCompletedCount = useMemo(() => {
    return habits.filter((h) => logs.some((l) => l.habitId === h.id && l.completed)).length;
  }, [habits, logs]);

  // Compute Active Goal for Widget
  const activeGoal = useMemo(() => {
    // 1. Check savings goals first
    if (savingsGoals && savingsGoals.length > 0) {
      const topSaving = savingsGoals.find((g: any) => {
        const curr = Number(g.currentAmount || 0);
        const tgt = Number(g.targetAmount || 1);
        return curr < tgt;
      }) || savingsGoals[0];

      if (topSaving) {
        const curr = Number(topSaving.currentAmount || 0);
        const tgt = Number(topSaving.targetAmount || 1);
        const pct = Math.min(100, Math.round((curr / tgt) * 100));
        return {
          id: topSaving.id || topSaving._id || "goal_saving",
          title: topSaving.name || topSaving.title || "Savings Milestone",
          progressPercentage: pct,
          icon: topSaving.icon || "💰",
          targetDate: topSaving.targetDate,
        };
      }
    }

    // 2. Fallback inspiring goal
    return {
      id: "goal_default",
      title: "Daily Focus & Goals",
      progressPercentage: 65,
      icon: "🎯",
    };
  }, [savingsGoals, user]);

  // Global Widget Sync Effect
  useEffect(() => {
    syncToWidget({
      safeToSpendDaily: budgetStats.dailySafeToSpend,
      remainingUpiBudget: budgetStats.remainingUpiBudget,
      remainingCashBudget: budgetStats.remainingCashBudget,
      totalAvailableUpiBudget: budgetStats.totalAvailableUpiBudget,
      totalAvailableCashBudget: budgetStats.totalAvailableCashBudget,
      currencySymbol,
      daysRemainingInMonth: budgetStats.daysRemainingInMonth,
      targetMonthLabel: budgetStats.targetMonthLabel.split(" ")[0],
      hasCashBudget: budgetStats.baseCashBudget > 0 || budgetStats.totalAvailableCashBudget > 0,
      todayExpense: dailyStats.todayExpense,
      todayRemaining: dailyStats.todayRemaining,
      dailyBudgetTarget: dailyStats.dailyBudgetTarget,
      customDailyBudget,
      isOverDailyBudget: dailyStats.isOverDailyBudget,
      overDailyAmount: dailyStats.overDailyAmount,
      habitsTotalCount: habits.length,
      habitsCompletedCount,
      habitsList,
      activeGoal,
    });
    // Sync Ambient Telemetry to Dynamic Island Live Activity Dock
    useLiveActivityStore.getState().updateAmbient({
      dailyCashLeft: dailyStats.todayRemaining,
      currencySymbol,
      habitsCompleted: habitsCompletedCount,
      totalHabits: habits.length,
      activeStreak: (user as any)?.streakCount || (user as any)?.streak || 1,
    });
  }, [budgetStats, dailyStats, customDailyBudget, currencySymbol, habits.length, habitsCompletedCount, habitsList, activeGoal, syncToWidget, user]);

  // Global Android On-Resume SMS Inbox Sync & Native Notification Caching Replay
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return;

    let cancelled = false;
    let removeNotifListener: (() => Promise<void>) | null = null;
    let appStateHandle: { remove: () => Promise<void> } | null = null;

    const runResumeSmsScan = async (showUpToDateToast = false) => {
      try {
        const explicitlyDisabled =
          localStorage.getItem("invictus_sms_auto_fetch_enabled") === "false" ||
          localStorage.getItem("invictus_sms_auto_sync") === "false";
        if (explicitlyDisabled) return;

        const { categories: cats, transactions: txs } = latestSyncContextRef.current;
        const result = await autoScanTodayBankSms(cats, txs, {
          forceCooldownBypass: showUpToDateToast,
          rangePreset: "this_month",
          addCategoryFn: addCategoryMutation.mutateAsync,
        });
        if (cancelled || !result) return;
        if (result.transactions.length > 0) {
          await bulkAddMutation.mutateAsync(result.transactions);
          toast.success(`Synced ${result.transactions.length} bank SMS this month`);
        } else if (showUpToDateToast) {
          toast.info("Month SMS checked · up to date");
        }
      } catch (err) {
        console.warn("[OmniWidgetSync]: Resume SMS scan skipped:", err);
      }
    };

    (async () => {
      removeNotifListener = await initNotificationTransactionListener(async (parsed) => {
        if (cancelled) return;
        const { categories: cats, transactions: txs } = latestSyncContextRef.current;
        if (txs.some((t) => t.dedupSignature === parsed.dedupSignature)) return;

        const categorizations = await categorizeMerchants([parsed.merchant], cats, {
          provider: "none",
          addCategoryFn: addCategoryMutation.mutateAsync,
        });
        const categoryId = categorizations[parsed.merchant]?.categoryId || "cat-general";

        await bulkAddMutation.mutateAsync([
          {
            amount: parsed.amount,
            type: "expense",
            note: parsed.merchant,
            categoryId,
            paymentMethod: parsed.paymentMethod,
            date: parsed.date,
            source: "bank_sms",
            dedupSignature: parsed.dedupSignature,
            sourceMetadata: {
              bankName: parsed.bankName,
              accountMasked: parsed.accountMasked || "",
              rawSender: parsed.bankName,
            },
          } as any,
        ]);
        toast.success(`Detected ${currencySymbol}${parsed.amount} at ${parsed.merchant}`);
        try {
          await LocalNotifications.schedule({
            notifications: [
              {
                id: Math.floor(Date.now() % 1000000),
                title: `⚡ Logged ${currencySymbol}${parsed.amount}: ${parsed.merchant}`,
                body: `Imported from ${parsed.bankName}. Tap to inspect in Money Ledger.`,
                channelId: "invictus_finance",
                extra: { url: "/money" },
              },
            ],
          });
        } catch {}
      });

      await runResumeSmsScan(true);

      appStateHandle = await App.addListener("appStateChange", ({ isActive }) => {
        if (!isActive || cancelled) return;
        replayCachedNotifications();
        runResumeSmsScan(false);
      });
    })();

    return () => {
      cancelled = true;
      removeNotifListener?.();
      appStateHandle?.remove();
    };
  }, [addCategoryMutation.mutateAsync, bulkAddMutation.mutateAsync]);

  return null;
}

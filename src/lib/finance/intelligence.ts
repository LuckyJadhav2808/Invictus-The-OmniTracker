import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  format,
  isValid,
  parseISO,
  subDays,
} from "date-fns";
import { type Transaction } from "@/types";
import { cleanMerchantDisplayName } from "@/lib/sms/merchant-display";
import { type MonthlyBudgetStats } from "@/lib/utils/budget-rollover";
import { normalizeMerchantKey } from "@/lib/sms/merchant-cache";

export interface SmartBurnForecast {
  weekdayAvgSpend: number;
  weekendAvgSpend: number;
  remainingWeekdays: number;
  remainingWeekends: number;
  projectedRemainingSpend: number;
  projectedMonthEndBalance: number;
  riskStatus: "surplus" | "tight" | "deficit";
  weekendPremiumPct: number;
  sampleDaysCount: number;
  isWeekendToday: boolean;
}

export interface DetectedRecurringMerchant {
  merchantKey: string;
  displayName: string;
  averageAmount: number;
  cadence: "weekly" | "biweekly" | "monthly";
  periodDays: number;
  occurrenceCount: number;
  lastChargedDate: string;
  nextExpectedDate: string;
  daysUntilNext: number;
  estimatedMonthlyCost: number;
  categoryId: string;
}

function isWeekendDay(d: Date): boolean {
  const day = d.getDay();
  return day === 0 || day === 6;
}

/**
 * Deterministic Smart Burn Forecast:
 * Weights weekday (Mon-Fri) vs weekend (Sat-Sun) spending from the past 30-60 days
 * to predict month-end balance instead of using flat `remaining / daysLeft`.
 */
export function computeSmartBurnForecast({
  transactions = [],
  monthlyStats,
  lookbackDays = 60,
  now = new Date(),
}: {
  transactions?: Transaction[];
  monthlyStats: Pick<
    MonthlyBudgetStats,
    "remainingBudget" | "totalAvailableBudget" | "monthlyExpense" | "currentDayOfMonth" | "isCurrentCalendarMonth"
  >;
  lookbackDays?: number;
  now?: Date;
}): SmartBurnForecast {
  const cutoffStr = format(subDays(now, lookbackDays), "yyyy-MM-dd");
  const todayStr = format(now, "yyyy-MM-dd");

  // Aggregate daily expenses in the lookback window
  const dailyTotals = new Map<string, number>();
  let earliestDateStr: string | null = null;

  for (const tx of transactions) {
    if (tx.type !== "expense" || !tx.date) continue;
    const dateKey = tx.date.slice(0, 10);
    if (dateKey < cutoffStr || dateKey > todayStr) continue;

    dailyTotals.set(dateKey, (dailyTotals.get(dateKey) || 0) + (Number(tx.amount) || 0));
    if (!earliestDateStr || dateKey < earliestDateStr) {
      earliestDateStr = dateKey;
    }
  }

  let weekdayTotal = 0;
  let weekdayDays = 0;
  let weekendTotal = 0;
  let weekendDays = 0;

  if (earliestDateStr) {
    const startDate = parseISO(earliestDateStr);
    const totalSpan = Math.min(lookbackDays, Math.max(1, differenceInCalendarDays(now, startDate) + 1));

    for (let i = 0; i < totalSpan; i++) {
      const cursor = addDays(startDate, i);
      const key = format(cursor, "yyyy-MM-dd");
      const spent = dailyTotals.get(key) || 0;
      if (isWeekendDay(cursor)) {
        weekendTotal += spent;
        weekendDays++;
      } else {
        weekdayTotal += spent;
        weekdayDays++;
      }
    }
  }

  const fallbackDaily =
    monthlyStats.currentDayOfMonth > 0
      ? monthlyStats.monthlyExpense / monthlyStats.currentDayOfMonth
      : 0;

  let weekdayAvgSpend = weekdayDays > 0 ? Math.round(weekdayTotal / weekdayDays) : Math.round(fallbackDaily);
  const weekendAvgSpend = weekendDays > 0 ? Math.round(weekendTotal / weekendDays) : weekdayAvgSpend;

  if (weekdayDays === 0 && weekendDays > 0) {
    weekdayAvgSpend = weekendAvgSpend;
  }

  // Count remaining weekdays and weekends after today in the current month
  let remainingWeekdays = 0;
  let remainingWeekends = 0;

  if (monthlyStats.isCurrentCalendarMonth) {
    const monthEnd = endOfMonth(now);
    const daysLeftAfterToday = Math.max(0, differenceInCalendarDays(monthEnd, now));
    for (let i = 1; i <= daysLeftAfterToday; i++) {
      const futureDay = addDays(now, i);
      if (isWeekendDay(futureDay)) {
        remainingWeekends++;
      } else {
        remainingWeekdays++;
      }
    }
  }

  const projectedRemainingSpend = Math.round(
    remainingWeekdays * weekdayAvgSpend + remainingWeekends * weekendAvgSpend
  );
  const projectedMonthEndBalance = Math.round(monthlyStats.remainingBudget - projectedRemainingSpend);

  let riskStatus: "surplus" | "tight" | "deficit" = "surplus";
  if (projectedMonthEndBalance < 0) {
    riskStatus = "deficit";
  } else if (
    monthlyStats.totalAvailableBudget > 0 &&
    projectedMonthEndBalance < monthlyStats.totalAvailableBudget * 0.15
  ) {
    riskStatus = "tight";
  }

  const weekendPremiumPct =
    weekdayAvgSpend > 0
      ? Math.round(((weekendAvgSpend - weekdayAvgSpend) / weekdayAvgSpend) * 100)
      : 0;

  return {
    weekdayAvgSpend,
    weekendAvgSpend,
    remainingWeekdays,
    remainingWeekends,
    projectedRemainingSpend,
    projectedMonthEndBalance,
    riskStatus,
    weekendPremiumPct,
    sampleDaysCount: weekdayDays + weekendDays,
    isWeekendToday: isWeekendDay(now),
  };
}

/**
 * Silent Recurring Detector:
 * Scans historical expense/UPI transactions to surface repeating merchants
 * (subscriptions, mess bills, gym, recharge) that are NOT yet tracked in Subscriptions.
 */
export function detectSilentRecurringMerchants({
  transactions = [],
  subscriptions = [],
  now = new Date(),
}: {
  transactions?: Transaction[];
  subscriptions?: Array<{ name?: string }>;
  now?: Date;
}): DetectedRecurringMerchant[] {
  const trackedNames = subscriptions
    .map((s) => normalizeMerchantKey(s.name || ""))
    .filter((k) => k.length >= 2);

  const groups = new Map<
    string,
    Array<{ date: string; parsedDate: Date; amount: number; displayName: string; categoryId: string }>
  >();

  for (const tx of transactions) {
    if (tx.type !== "expense" || !tx.date || !tx.note) continue;
    const amt = Number(tx.amount) || 0;
    if (amt <= 0) continue;

    const key = normalizeMerchantKey(tx.note);
    if (key.length < 3) continue;

    // Skip if already tracked as a subscription
    if (trackedNames.some((subKey) => key.includes(subKey) || subKey.includes(key))) {
      continue;
    }

    const parsedDate = parseISO(tx.date.slice(0, 10));
    if (!isValid(parsedDate)) continue;

    const list = groups.get(key) || [];
    list.push({
      date: tx.date.slice(0, 10),
      parsedDate,
      amount: amt,
      displayName: tx.note.trim(),
      categoryId: tx.categoryId || "cat-bills",
    });
    groups.set(key, list);
  }

  const detected: DetectedRecurringMerchant[] = [];

  for (const [merchantKey, entries] of groups.entries()) {
    // Collapse multiple transactions on the same day, sort chronologically
    const byDate = new Map<string, typeof entries[number]>();
    for (const entry of entries) {
      if (!byDate.has(entry.date)) {
        byDate.set(entry.date, entry);
      }
    }
    const uniqueSorted = Array.from(byDate.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    if (uniqueSorted.length < 2) continue;

    // Check amount consistency (±20% of median)
    const amounts = uniqueSorted.map((e) => e.amount).sort((a, b) => a - b);
    const median = amounts[Math.floor(amounts.length / 2)];
    const amountsConsistent = amounts.every(
      (a) => Math.abs(a - median) <= Math.max(10, median * 0.2)
    );
    if (!amountsConsistent) continue;

    // Compute intervals in days between consecutive charges
    const intervals: number[] = [];
    for (let i = 1; i < uniqueSorted.length; i++) {
      intervals.push(
        differenceInCalendarDays(uniqueSorted[i].parsedDate, uniqueSorted[i - 1].parsedDate)
      );
    }
    const avgInterval = intervals.reduce((s, v) => s + v, 0) / intervals.length;

    let cadence: "weekly" | "biweekly" | "monthly" | null = null;
    let periodDays = 30;
    let monthlyMultiplier = 1;

    if (avgInterval >= 5 && avgInterval <= 9) {
      cadence = "weekly";
      periodDays = 7;
      monthlyMultiplier = 4.33;
    } else if (avgInterval >= 12 && avgInterval <= 17) {
      cadence = "biweekly";
      periodDays = 14;
      monthlyMultiplier = 2.16;
    } else if (avgInterval >= 25 && avgInterval <= 36) {
      cadence = "monthly";
      periodDays = 30;
      monthlyMultiplier = 1;
    }

    if (!cadence) continue;

    const latest = uniqueSorted[uniqueSorted.length - 1];
    const nextExpected = addDays(latest.parsedDate, periodDays);
    const daysUntilNext = differenceInCalendarDays(nextExpected, now);

    // Ignore stale patterns that haven't charged in > 45 days past due
    if (daysUntilNext < -45) continue;

    const avgAmount = Math.round(
      uniqueSorted.reduce((s, e) => s + e.amount, 0) / uniqueSorted.length
    );

    detected.push({
      merchantKey,
      displayName: latest.displayName,
      averageAmount: avgAmount,
      cadence,
      periodDays,
      occurrenceCount: uniqueSorted.length,
      lastChargedDate: latest.date,
      nextExpectedDate: format(nextExpected, "yyyy-MM-dd"),
      daysUntilNext,
      estimatedMonthlyCost: Math.round(avgAmount * monthlyMultiplier),
      categoryId: latest.categoryId,
    });
  }

  return detected.sort((a, b) => Math.abs(a.daysUntilNext) - Math.abs(b.daysUntilNext));
}

export interface DuplicateTransactionPair {
  primaryId: string;
  duplicateId: string;
  merchant: string;
  amount: number;
  date: string;
}

/**
 * Flags likely duplicate entries (e.g. an SMS alert logged alongside a manual entry):
 * same type, exact rounded amount, same humanized merchant, within 1 calendar day.
 */
export function detectDuplicateTransactions(
  transactions: Transaction[]
): DuplicateTransactionPair[] {
  const pairs: DuplicateTransactionPair[] = [];
  const seenDuplicates = new Set<string>();

  const normalized = transactions
    .filter((tx) => tx.id && tx.date && Number(tx.amount) > 0)
    .map((tx) => {
      const dateStr = tx.date.slice(0, 10);
      const parsedDate = parseISO(dateStr);
      const merchant = cleanMerchantDisplayName(tx.note || "");
      return {
        id: tx.id,
        type: tx.type,
        amount: Math.round(Number(tx.amount) * 100) / 100,
        dateStr,
        parsedDate,
        merchant,
        merchantKey: merchant.toLowerCase(),
      };
    })
    .filter((tx) => !Number.isNaN(tx.parsedDate.getTime()) && tx.merchantKey !== "upi payment");

  for (let i = 0; i < normalized.length; i++) {
    const a = normalized[i];
    if (seenDuplicates.has(a.id)) continue;

    for (let j = i + 1; j < normalized.length; j++) {
      const b = normalized[j];
      if (seenDuplicates.has(b.id)) continue;
      if (a.type !== b.type) continue;
      if (a.amount !== b.amount) continue;
      if (a.merchantKey !== b.merchantKey) continue;

      const dayDiff = Math.abs(differenceInCalendarDays(a.parsedDate, b.parsedDate));
      if (dayDiff <= 1) {
        pairs.push({
          primaryId: a.id,
          duplicateId: b.id,
          merchant: a.merchant,
          amount: a.amount,
          date: a.dateStr,
        });
        seenDuplicates.add(b.id);
      }
    }
  }

  return pairs;
}

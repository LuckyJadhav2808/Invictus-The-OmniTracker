"use client";

import { useState, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, BarChart2, Flame, ArrowRight, Loader2 } from "lucide-react";
import { useHabits, useStreaks } from "@/lib/queries/goals";
import { useCategories, useTransactions } from "@/lib/queries/money";
import { useAuth } from "@/components/shared/AuthProvider";
import { getCurrencySymbol } from "@/lib/utils/currency";
import { resolveAnalyticsTab, type AnalyticsTab } from "@/lib/navigation/analytics-tab";
import { StrobiCompanion } from "@/components/mascot/StrobiCompanion";
import { useMascotStore } from "@/store/mascot-store";
import { YearlyActivityMatrix } from "@/components/profile/YearlyActivityMatrix";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const PIE_COLORS = ["#67C7E4", "#F2A79A", "#E6BA62", "#8FD1A2", "#C5B4E3", "#EFA8C4"];

function AnalyticsHubContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const currencySymbol = getCurrencySymbol(user?.currency || "INR");
  const storeColor = useMascotStore((s) => s.colorTheme);
  const storeExpr = useMascotStore((s) => s.expression);

  const { data: habits = [] } = useHabits();
  const { data: streaks = {} } = useStreaks();
  const { data: categories = [] } = useCategories();
  const { data: transactions = [] } = useTransactions();

  const [activeTab, setActiveTab] = useState<AnalyticsTab>(() =>
    resolveAnalyticsTab(searchParams.get("tab"))
  );

  const streakValues = Object.values(streaks);
  const activeStreak = streakValues.reduce((m, s) => Math.max(m, s?.currentStreak || 0), 0);
  const recordStreak = streakValues.reduce((m, s) => Math.max(m, s?.longestStreak || 0), 0);

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalSpent = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const netSavings = Math.max(0, totalIncome - totalSpent);

  const habitChartData = useMemo(() => {
    return habits.slice(0, 6).map((h) => ({
      name: h.title.slice(0, 10),
      streak: streaks[h.id]?.currentStreak || 0,
    }));
  }, [habits, streaks]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        map.set(t.categoryId, (map.get(t.categoryId) || 0) + Number(t.amount || 0));
      });
    return Array.from(map.entries())
      .map(([catId, value]) => ({
        name: categories.find((c) => c.id === catId)?.name || "Other",
        value: Math.round(value),
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [transactions, categories]);

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-lavender)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[1040px] px-5 sm:px-8 pt-4 flex flex-col gap-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/today");
            }}
            className="h-10 px-4 rounded-full bg-white text-[#1B1917] text-[13.5px] font-semibold inline-flex items-center gap-2 shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <ArrowLeft className="size-4 stroke-[2.3]" />
            <span className="hidden sm:inline">Back to Today Overview</span>
            <span className="sm:hidden">Today</span>
          </button>

          <span className="lg:hidden size-10 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)]">
            <BarChart2 className="size-4.5 text-[#1B1917]" />
          </span>
        </header>

        {/* Hero Heading + Tab Switcher */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <h1 className="font-heading text-[44px] sm:text-[56px] leading-[1.05] tracking-[-0.02em] text-[#1B1917]">
                <span className="lg:hidden">Life Momentum</span>
                <span className="hidden lg:inline">Life Momentum Hub</span>
              </h1>
              <p className="text-[13.5px] font-mono font-medium text-[#1B1917]/75 flex items-center gap-2">
                <span className="size-2 rounded-full bg-[#1B1917]" aria-hidden="true" />
                <span>Habits {habits.length} · Savings {currencySymbol}{Math.round(netSavings).toLocaleString("en-IN")}</span>
              </p>
            </div>
            <div className="lg:hidden rotate-6 shrink-0">
              <StrobiCompanion
                size={52}
                gear="none"
                showGear={false}
                showAura={false}
                colorTheme={storeColor}
                expression={storeExpr}
                interactive={false}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 rounded-full bg-white p-1 lg:w-[280px]">
            {(["goals", "money", "matrix"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setActiveTab(tab);
                }}
                className={cn(
                  "h-9 rounded-full text-[13px] font-semibold capitalize cursor-pointer transition-colors",
                  activeTab === tab ? "bg-[#1B1917] text-white" : "text-[#57524C] hover:text-[#1B1917]"
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </section>

        {/* Stat Trio */}
        {activeTab === "money" ? (
          <section className="grid grid-cols-3 gap-3">
            <div className="rounded-[24px] bg-white p-4 sm:p-5">
              <p className="text-[12.5px] font-medium text-[#57524C]">Income</p>
              <p className="font-heading text-[28px] sm:text-[38px] leading-none text-[#167A45] mt-1 tabular-nums">
                {currencySymbol}{Math.round(totalIncome).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-[24px] bg-white p-4 sm:p-5">
              <p className="text-[12.5px] font-medium text-[#57524C]">Spent</p>
              <p className="font-heading text-[28px] sm:text-[38px] leading-none text-[#1B1917] mt-1 tabular-nums">
                {currencySymbol}{Math.round(totalSpent).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-[24px] bg-white p-4 sm:p-5">
              <p className="text-[12.5px] font-medium text-[#57524C]">Entries</p>
              <p className="font-heading text-[28px] sm:text-[38px] leading-none text-[#1B1917] mt-1 tabular-nums">
                {transactions.length}
              </p>
            </div>
          </section>
        ) : (
          <section className="grid grid-cols-3 gap-3">
            <div className="rounded-[24px] bg-white p-4 sm:p-5">
              <p className="text-[12.5px] font-medium text-[#57524C]">
                <span className="sm:hidden">Active</span>
                <span className="hidden sm:inline">Active Streak</span>
              </p>
              <p className="font-heading text-[32px] sm:text-[42px] leading-none text-[#1B1917] mt-1 tabular-nums">
                {activeStreak}d
              </p>
            </div>
            <div className="rounded-[24px] bg-white p-4 sm:p-5">
              <p className="text-[12.5px] font-medium text-[#57524C]">
                <span className="sm:hidden">Record</span>
                <span className="hidden sm:inline">Record Streak</span>
              </p>
              <p className="font-heading text-[32px] sm:text-[42px] leading-none text-[#1B1917] mt-1 tabular-nums">
                {recordStreak}d
              </p>
            </div>
            <div className="rounded-[24px] bg-white p-4 sm:p-5">
              <p className="text-[12.5px] font-medium text-[#57524C]">
                <span className="sm:hidden">Habits</span>
                <span className="hidden sm:inline">Active Habits</span>
              </p>
              <p className="font-heading text-[32px] sm:text-[42px] leading-none text-[#1B1917] mt-1 tabular-nums">
                {habits.length}
              </p>
            </div>
          </section>
        )}

        {/* Content Body */}
        {activeTab === "goals" && (
          habits.length === 0 ? (
            <section className="flex-1 flex flex-col items-center justify-center text-center py-14 gap-3.5">
              <span className="size-12 rounded-full bg-white flex items-center justify-center shadow-[0_2px_10px_rgba(23,21,19,0.06)]">
                <Flame className="size-5 text-[#1B1917]" />
              </span>
              <h2 className="text-[20px] font-semibold text-[#1B1917]">No Habit Streaks Recorded Yet</h2>
              <p className="text-[14.5px] text-[#1B1917]/75 max-w-sm">
                Check off your daily habits in Today Overview or Habits &amp; Health to illuminate your streak consistency matrix.
              </p>
              <button
                type="button"
                onClick={() => router.push("/goals")}
                className="mt-1 h-11 px-6 rounded-full bg-[#1B1917] text-white text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Open Habits Hub</span>
                <ArrowRight className="size-4" />
              </button>
            </section>
          ) : (
            <section className="rounded-[24px] bg-white p-5 space-y-3">
              <h2 className="text-[16px] font-semibold text-[#1B1917]">Current Streaks</h2>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={habitChartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#57524C" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#8E877E" }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 14, border: "none" }} />
                    <Bar dataKey="streak" fill="#C5B4E3" radius={[10, 10, 4, 4]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )
        )}

        {activeTab === "money" && (
          <section className="rounded-[24px] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-[18px] font-semibold text-[#1B1917]">Spend Breakdown</h2>
                <p className="text-[13.5px] text-[#57524C]">
                  Top expense categories across your ledger.
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/money/analytics")}
                className="h-10 px-5 rounded-full bg-[#1B1917] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <span>Deep Analytics</span>
                <ArrowRight className="size-3.5" />
              </button>
            </div>

            {categoryChartData.length === 0 ? (
              <p className="text-[14px] text-[#57524C] py-8 text-center">
                No expenses recorded yet. Log your first entry in Money.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={84}
                        paddingAngle={3}
                      >
                        {categoryChartData.map((entry, idx) => (
                          <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => `${currencySymbol}${Number(val || 0).toLocaleString("en-IN")}`}
                        contentStyle={{ borderRadius: 14, border: "none" }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2">
                  {categoryChartData.map((entry, idx) => (
                    <div key={entry.name} className="flex items-center justify-between text-[13.5px]">
                      <span className="inline-flex items-center gap-2 text-[#1B1917]">
                        <span
                          className="size-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        <span className="truncate">{entry.name}</span>
                      </span>
                      <span className="font-mono font-medium text-[#57524C] tabular-nums">
                        {currencySymbol}{entry.value.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === "matrix" && (
          <section className="rounded-[24px] bg-white p-4 sm:p-5 overflow-hidden">
            <YearlyActivityMatrix initialRange="3m" title="Consistency Matrix" />
          </section>
        )}
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] w-full bg-[var(--pastel-lavender)] flex items-center justify-center">
          <Loader2 className="size-7 text-[#1B1917] animate-spin" />
        </div>
      }
    >
      <AnalyticsHubContent />
    </Suspense>
  );
}

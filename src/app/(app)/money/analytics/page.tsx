"use client";

import { useState, useMemo, Suspense } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { format } from "date-fns";
import { ChevronLeft, FileDown } from "lucide-react";
import { useCategories, useTransactions } from "@/lib/queries/money";
import { soundFX } from "@/components/shared/SoundFX";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

const PDFExportModal = dynamic(
  () => import("@/components/money/PDFExportModal").then((m) => m.PDFExportModal),
  { ssr: false }
);

function MoneyAnalyticsContent() {
  const router = useRouter();
  const { data: categories = [] } = useCategories();
  const { data: transactions = [] } = useTransactions();
  const [isExportOpen, setIsExportOpen] = useState(false);

  const monthKey = format(new Date(), "yyyy-MM");
  const monthLabel = format(new Date(), "MMMM yyyy");

  const monthTx = useMemo(
    () => transactions.filter((tx) => tx.date?.startsWith(monthKey)),
    [transactions, monthKey]
  );

  const totalSpent = monthTx
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalIncome = monthTx
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + Number(t.amount || 0), 0);

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    monthTx
      .filter((t) => t.type === "expense")
      .forEach((tx) => {
        const cat = categories.find((c) => c.id === tx.categoryId)?.name || "General";
        map.set(cat, (map.get(cat) || 0) + Number(tx.amount || 0));
      });
    return Array.from(map.entries())
      .map(([name, amount]) => ({ name, amount: Math.round(amount) }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
  }, [monthTx, categories]);

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[960px] px-5 sm:px-8 pt-4 space-y-6">
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/money");
            }}
            aria-label="Back to Money"
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setIsExportOpen(true);
            }}
            className="h-11 px-4 rounded-full bg-[#1B1917] text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileDown className="size-4" />
            <span>Export PDF</span>
          </button>
        </header>

        <section className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-heading text-[52px] sm:text-[60px] leading-[1.05] tracking-[-0.02em] text-[#1B1917]">
              Analytics
            </h1>
            <p className="text-[14px] font-medium text-[#1B1917]/75">
              {monthLabel} · {monthTx.length} entries
            </p>
          </div>
        </section>

        <section className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
          <div className="rounded-[24px] bg-white p-5">
            <div className="font-heading text-[34px] sm:text-[40px] leading-none text-[#1B1917] tabular-nums">
              ₹{Math.round(totalSpent).toLocaleString("en-IN")}
            </div>
            <p className="text-[13px] font-medium text-[#57524C] mt-1.5">spent this month</p>
          </div>
          <div className="rounded-[24px] bg-white p-5">
            <div className="font-heading text-[34px] sm:text-[40px] leading-none text-[#167A45] tabular-nums">
              ₹{Math.round(totalIncome).toLocaleString("en-IN")}
            </div>
            <p className="text-[13px] font-medium text-[#57524C] mt-1.5">income logged</p>
          </div>
          <div className="rounded-[24px] bg-white p-5 col-span-2 sm:col-span-1">
            <div className="font-heading text-[34px] sm:text-[40px] leading-none text-[#1B1917] tabular-nums">
              ₹{Math.round(totalIncome - totalSpent).toLocaleString("en-IN")}
            </div>
            <p className="text-[13px] font-medium text-[#57524C] mt-1.5">net flow</p>
          </div>
        </section>

        <section className="rounded-[24px] bg-white p-5 space-y-4">
          <h2 className="text-[16px] font-semibold text-[#1B1917]">Top spending categories</h2>
          {chartData.length === 0 ? (
            <p className="text-[14px] text-[#57524C] py-8 text-center">
              Log expenses this month to see your spending breakdown.
            </p>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#57524C" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#8E877E" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [`₹${Number(val).toLocaleString("en-IN")}`, "Spent"]}
                    contentStyle={{ borderRadius: 16, border: "none", boxShadow: "0 4px 14px rgba(0,0,0,0.08)" }}
                  />
                  <Bar dataKey="amount" fill="#8FD1A2" radius={[10, 10, 4, 4]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {isExportOpen && (
        <PDFExportModal
          open={isExportOpen}
          onOpenChange={setIsExportOpen}
          transactions={transactions}
          categories={categories}
          currentMonthKey={monthKey}
          currencySymbol="₹"
        />
      )}
    </div>
  );
}

export default function MoneyAnalyticsPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)]" />}>
      <MoneyAnalyticsContent />
    </Suspense>
  );
}

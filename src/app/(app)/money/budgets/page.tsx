"use client";

import { useState, useMemo, Suspense } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { format, endOfMonth, differenceInCalendarDays } from "date-fns";
import { ChevronLeft, MoreHorizontal, Plus, SlidersHorizontal } from "lucide-react";
import {
  useCategories,
  useTransactions,
  useBudgetPreferences,
  useAddCategory,
  useUpdateCategory,
  useDeleteCategory,
} from "@/lib/queries/money";
import { useAuth } from "@/components/shared/AuthProvider";
import { getCurrencySymbol } from "@/lib/utils/currency";
import { strobiToast } from "@/lib/utils/toasts";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "@/components/money/MoneyQuickActionsAndCards";
import { type Category } from "@/types";

const CategoryFormModal = dynamic(
  () => import("@/components/money/modals/CategoryFormModal").then((m) => m.CategoryFormModal),
  { ssr: false }
);

function SegmentedBar({ pct }: { pct: number }) {
  const filled = Math.min(10, Math.round(pct / 10));
  const color =
    pct >= 95 ? "bg-[#D93838]" : pct >= 70 ? "bg-[#E6BA62]" : pct >= 40 ? "bg-[#8FD1A2]" : "bg-[#67C7E4]";
  return (
    <div className="grid grid-cols-10 gap-1" aria-hidden="true">
      {Array.from({ length: 10 }).map((_, i) => (
        <span
          key={i}
          className={cn("h-2 rounded-full transition-colors", i < filled ? color : "bg-[#EDE9E3]")}
        />
      ))}
    </div>
  );
}

function BudgetShieldSticker() {
  return (
    <svg width="78" height="82" viewBox="0 0 80 86" fill="none" className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]" aria-hidden="true">
      <path d="M40 8L68 18V40C68 57 56.5 70.5 40 77.5C23.5 70.5 12 57 12 40V18L40 8Z" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="10" strokeLinejoin="round" />
      <path d="M40 10L66 19.5V40C66 55.5 55.5 68 40 74.5C24.5 68 14 55.5 14 40V19.5L40 10Z" fill="#8FD1A2" stroke="#1B1917" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="40" cy="41" r="14" fill="#E6BA62" stroke="#1B1917" strokeWidth="2.2" />
      <text x="40" y="47" textAnchor="middle" className="font-heading text-[18px] fill-[#1B1917]">₹</text>
    </svg>
  );
}

function BudgetsPageContent() {
  const router = useRouter();
  const { user } = useAuth();
  const currencySymbol = getCurrencySymbol(user?.currency || "INR");
  const { data: categories = [] } = useCategories();
  const { data: transactions = [] } = useTransactions();
  const { data: budgetPrefs } = useBudgetPreferences();
  const addCatMutation = useAddCategory();
  const updateCatMutation = useUpdateCategory();
  const deleteCatMutation = useDeleteCategory();

  const [activeTab, setActiveTab] = useState<"limits" | "pace">("limits");
  const [isCatOpen, setIsCatOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const monthKey = format(new Date(), "yyyy-MM");
  const monthLabel = format(new Date(), "MMMM");
  const upiBudget = budgetPrefs?.upiBudget ?? 10000;
  const cashBudget = budgetPrefs?.cashBudget ?? 5000;
  const totalAllowance = upiBudget + cashBudget;

  const spendByCat = useMemo(() => {
    const map = new Map<string, number>();
    transactions.forEach((tx) => {
      if (tx.type === "expense" && tx.date?.startsWith(monthKey)) {
        map.set(tx.categoryId, (map.get(tx.categoryId) || 0) + Number(tx.amount || 0));
      }
    });
    return map;
  }, [transactions, monthKey]);

  const totalSpent = useMemo(
    () => Array.from(spendByCat.values()).reduce((s, v) => s + v, 0),
    [spendByCat]
  );
  const daysLeft = Math.max(1, differenceInCalendarDays(endOfMonth(new Date()), new Date()) + 1);
  const safeDaily = Math.max(0, Math.round((totalAllowance - totalSpent) / daysLeft));
  const expenseCats = categories.filter((c) => c.type !== "income");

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
            aria-label="Allowance settings"
            onClick={() => {
              soundFX.playPop();
              router.push("/money/allowance");
            }}
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <MoreHorizontal className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>
        </header>

        <section className="flex items-start justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <h1 className="font-heading text-[52px] sm:text-[60px] leading-[1.05] tracking-[-0.02em] text-[#1B1917]">
              Budgets
            </h1>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                router.push("/money/allowance");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] cursor-pointer"
            >
              <SlidersHorizontal className="size-3.5 stroke-[2.2]" />
              <span>Set monthly allowance</span>
            </button>
            <p className="text-[13.5px] font-medium text-[#1B1917]/75">
              {monthLabel} · {totalSpent <= totalAllowance ? "On Track" : "Over Limit"}
            </p>
          </div>
          <div className="rotate-6 shrink-0">
            <BudgetShieldSticker />
          </div>
        </section>

        <nav aria-label="Budgets view" className="grid grid-cols-2 border-b border-[#1B1917]/15">
          {(["limits", "pace"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setActiveTab(tab);
              }}
              className={cn(
                "pb-3 text-center text-[15.5px] font-semibold border-b-2 transition-colors cursor-pointer",
                activeTab === tab
                  ? "text-[#1B1917] border-[#1B1917]"
                  : "text-[#1B1917]/55 border-transparent"
              )}
            >
              {tab === "limits" ? "Limits" : "Pace"}
            </button>
          ))}
        </nav>

        <div className="space-y-5">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setEditingCategory(null);
              setIsCatOpen(true);
            }}
            className="w-full rounded-[24px] bg-white p-5 flex items-center gap-4 text-left active:scale-[0.985] transition-transform cursor-pointer"
          >
            <span className="size-11 rounded-full bg-[#1B1917] text-white flex items-center justify-center shrink-0">
              <Plus className="size-5 stroke-[2.4]" />
            </span>
            <span>
              <span className="block text-[16px] font-semibold text-[#1B1917]">Add category cap</span>
              <span className="block text-[13.5px] text-[#57524C]">Set a monthly limit for any spending group</span>
            </span>
          </button>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="rounded-[24px] bg-white p-5">
              <div className="font-heading text-[36px] sm:text-[42px] leading-none text-[#1B1917] tabular-nums">
                ₹{totalAllowance.toLocaleString("en-IN")}
              </div>
              <p className="text-[13px] font-medium text-[#57524C] mt-1.5">spendable allowance</p>
            </div>
            <div className="rounded-[24px] bg-white p-5">
              <div className="font-heading text-[36px] sm:text-[42px] leading-none text-[#1B1917] tabular-nums">
                ₹{safeDaily.toLocaleString("en-IN")}<span className="font-sans text-[16px] font-semibold">/day</span>
              </div>
              <p className="text-[13px] font-medium text-[#57524C] mt-1.5">safe daily pace</p>
            </div>
          </div>

          {activeTab === "limits" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[#1B1917]">Category Caps</h2>
                <span className="font-mono text-[12px] text-[#1B1917]/65">{expenseCats.length} active</span>
              </div>

              {expenseCats.length === 0 ? (
                <div className="rounded-[24px] bg-white p-8 text-center text-[14.5px] text-[#57524C]">
                  No category caps yet. Tap above to add one.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {expenseCats.map((cat) => {
                    const spent = spendByCat.get(cat.id) || 0;
                    const cap = cat.monthlyBudget || 3000;
                    const pct = cap > 0 ? Math.round((spent / cap) * 100) : 0;
                    const left = Math.max(0, cap - spent);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setEditingCategory(cat);
                          setIsCatOpen(true);
                        }}
                        className="rounded-[22px] bg-white p-4 text-left space-y-3 active:scale-[0.99] transition-transform cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={cn(
                                "size-10 rounded-full flex items-center justify-center shrink-0 text-[#141210]",
                                pct >= 95
                                  ? "bg-[var(--pastel-coral)]/50"
                                  : pct >= 70
                                  ? "bg-[var(--pastel-gold)]/55"
                                  : cat.color === "emerald"
                                  ? "bg-[var(--pastel-mint)]/55"
                                  : cat.color === "sky"
                                  ? "bg-[var(--pastel-sky)]/55"
                                  : cat.color === "coral"
                                  ? "bg-[var(--pastel-coral)]/45"
                                  : cat.color === "indigo"
                                  ? "bg-[var(--pastel-lavender)]/55"
                                  : cat.color === "pink"
                                  ? "bg-[var(--pastel-rose)]/55"
                                  : "bg-[#F2EEE8]"
                              )}
                            >
                              <CategoryIcon name={cat.icon || "Wallet"} className="size-4 text-[#1B1917]" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[15px] font-semibold text-[#1B1917] truncate">{cat.name}</p>
                              <p className="font-mono text-[12px] text-[#57524C]">
                                ₹{Math.round(spent).toLocaleString("en-IN")} / ₹{Math.round(cap).toLocaleString("en-IN")}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-heading text-[22px] leading-none text-[#1B1917]">
                              ₹{Math.round(left).toLocaleString("en-IN")}
                            </p>
                            <p className="font-mono text-[11px] text-[#57524C]">left · {pct}%</p>
                          </div>
                        </div>
                        <SegmentedBar pct={pct} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-[24px] bg-white p-5 space-y-3">
              <h2 className="text-[16px] font-semibold text-[#1B1917]">Monthly Burn Pace</h2>
              <SegmentedBar pct={totalAllowance > 0 ? Math.round((totalSpent / totalAllowance) * 100) : 0} />
              <div className="flex items-center justify-between text-[13.5px] text-[#57524C]">
                <span>Spent: ₹{Math.round(totalSpent).toLocaleString("en-IN")}</span>
                <span>{daysLeft} days left in {monthLabel}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {isCatOpen && (
        <CategoryFormModal
          open={isCatOpen}
          onOpenChange={setIsCatOpen}
          initialData={editingCategory}
          currencySymbol={currencySymbol}
          onSave={async (payload) => {
            if (payload.id) {
              await updateCatMutation.mutateAsync(payload as Parameters<typeof updateCatMutation.mutateAsync>[0]);
              strobiToast.money("Cap updated");
            } else {
              await addCatMutation.mutateAsync(payload as Parameters<typeof addCatMutation.mutateAsync>[0]);
              strobiToast.money("Cap added");
            }
          }}
          onDelete={async (id) => {
            await deleteCatMutation.mutateAsync(id);
            strobiToast.money("Cap removed");
          }}
        />
      )}
    </div>
  );
}

export default function MoneyBudgetsPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)]" />}>
      <BudgetsPageContent />
    </Suspense>
  );
}

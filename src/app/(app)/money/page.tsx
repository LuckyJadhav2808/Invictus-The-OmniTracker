"use client";

import { useState, useMemo, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { format, parseISO, addMonths, subMonths } from "date-fns";
import {
  Plus,
  MoreHorizontal,
  Search,
  Wallet,
  Mail,
  Receipt,
  PiggyBank,
  Tag,
  Target,
  Repeat,
  BarChart2,
  FileDown,
  Users,
  Settings,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  ArrowDownLeft,
  Eye,
  EyeOff,
  Camera,
  ArrowRightLeft,
  Sparkles,
  Calculator,
} from "lucide-react";
import {
  useCategories,
  useTransactions,
  useBudgetPreferences,
  useAddTransaction,
  useUpdateTransaction,
  useDeleteTransaction,
} from "@/lib/queries/money";
import { useAuth } from "@/components/shared/AuthProvider";
import {
  computeMonthlyBudgetStats,
  computeDailyBudgetStats,
} from "@/lib/utils/budget-rollover";
import {
  getPendingSmsTransactions,
  removePendingSmsTransaction,
} from "@/lib/sms/sms-sync-service";
import { detectCategoryFromNote } from "@/lib/utils/merchant-categorizer";
import { PendingSmsTransactionsBanner } from "@/components/money/PendingSmsTransactionsBanner";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { HeaderProfileActions } from "@/components/shared/HeaderProfileActions";
import { StrobiCompanion } from "@/components/mascot/StrobiCompanion";
import { soundFX } from "@/components/shared/SoundFX";
import { getCurrencySymbol as resolveCurrencySymbol } from "@/lib/utils/currency";
import { strobiToast, toast } from "@/lib/utils/toasts";
import { cn } from "@/lib/utils";
import { isCashTransaction } from "@/lib/utils/budget-rollover";
import { CategoryIcon } from "@/components/money/MoneyQuickActionsAndCards";
import { TransactionDetailModal } from "@/components/money/modals/TransactionDetailModal";
import { getPastelBadgeStyle, formatLedgerDateShort } from "@/lib/ui/category-colors";
import type { Transaction } from "@/types";

const TransactionFormModal = dynamic(
  () => import("@/components/money/modals/TransactionFormModal").then((m) => m.TransactionFormModal),
  { ssr: false }
);
const NeobrutalistCalculator = dynamic(
  () => import("@/components/shared/NeobrutalistCalculator").then((m) => m.NeobrutalistCalculator),
  { ssr: false }
);
const BulkExpenseModal = dynamic(
  () => import("@/components/money/BulkExpenseModal").then((m) => m.BulkExpenseModal),
  { ssr: false }
);
const MoveMoneyModal = dynamic(
  () => import("@/components/money/modals/MoveMoneyModal").then((m) => m.MoveMoneyModal),
  { ssr: false }
);
const LearnedMerchantDictionaryModal = dynamic(
  () =>
    import("@/components/money/modals/LearnedMerchantDictionaryModal").then(
      (m) => m.LearnedMerchantDictionaryModal
    ),
  { ssr: false }
);
const PDFExportModal = dynamic(
  () => import("@/components/money/PDFExportModal").then((m) => m.PDFExportModal),
  { ssr: false }
);

function MoneyLoadingSkeleton() {
  return (
    <div className="space-y-2.5" aria-busy="true" aria-label="Loading transactions">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-[72px] rounded-[22px] bg-surface/75 px-4 flex items-center justify-between gap-3 animate-pulse"
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <span className="size-10 rounded-full bg-surface-recessed shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-2/5 rounded-full bg-surface-recessed" />
              <div className="h-2.5 w-1/4 rounded-full bg-[#F5F2EC]" />
            </div>
          </div>
          <span className="h-4 w-16 rounded-full bg-surface-recessed shrink-0" />
        </div>
      ))}
    </div>
  );
}

function MoneyPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const pendingSmsParam = searchParams.get("pending_sms");
  const editSmsParam = searchParams.get("edit_sms");
  const importSmsParam = searchParams.get("import_sms");
  const sigParam = searchParams.get("sig");

  const { data: categories = [] } = useCategories();
  const { data: transactions = [], isLoading: txLoading } = useTransactions();
  const { data: budgetPrefs } = useBudgetPreferences();
  const addTxMutation = useAddTransaction();
  const updateTxMutation = useUpdateTransaction();
  const deleteTxMutation = useDeleteTransaction();

  const currentCalMonthKey = useMemo(() => format(new Date(), "yyyy-MM"), []);
  const todayStr = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);

  // Session-persisted month & category filters
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    if (typeof window !== "undefined") {
      try {
        return sessionStorage.getItem("invictus_ledger_month") || format(new Date(), "yyyy-MM");
      } catch {}
    }
    return format(new Date(), "yyyy-MM");
  });

  const [selectedCatId, setSelectedCatId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      try {
        return sessionStorage.getItem("invictus_ledger_category") || "all";
      } catch {}
    }
    return "all";
  });

  const [filterType, setFilterType] = useState<"all" | "expense" | "income">("all");
  const [hideBalances, setHideBalances] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Sheets & remaining specialized modals (no duplicates of sub-pages)
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [isMonthOpen, setIsMonthOpen] = useState(false);
  const [isTxOpen, setIsTxOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [pendingSmsToRegister, setPendingSmsToRegister] = useState<{
    dedupSignature: string;
    pendingId?: string;
  } | null>(null);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [isMoveOpen, setIsMoveOpen] = useState(false);
  const [isMerchantRulesOpen, setIsMerchantRulesOpen] = useState(false);
  const [isCalcOpen, setIsCalcOpen] = useState(false);

  // Dynamic currency resolution (matches /today)
  const [currency, setCurrency] = useState("INR");
  useEffect(() => {
    if (user?.currency) {
      setCurrency(user.currency);
    } else if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("invictus_user_profile");
        if (stored) {
          const parsed = JSON.parse(stored) as { currency?: string };
          if (parsed.currency) setCurrency(parsed.currency);
        }
      } catch {}
    }
  }, [user]);
  const currencySymbol = useMemo(() => resolveCurrencySymbol(currency), [currency]);

  const effectiveMonthKey = selectedMonth === "all" ? currentCalMonthKey : selectedMonth;
  const activeMonthDate = useMemo(() => {
    try {
      const parsed = parseISO(`${effectiveMonthKey}-01`);
      return isNaN(parsed.getTime()) ? new Date() : parsed;
    } catch {
      return new Date();
    }
  }, [effectiveMonthKey]);
  const monthLabel = selectedMonth === "all" ? "All time" : format(activeMonthDate, "MMMM yyyy");

  const handleSelectMonth = useCallback((monthKey: string) => {
    setSelectedMonth(monthKey);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem("invictus_ledger_month", monthKey);
      } catch {}
    }
  }, []);

  const handleSelectCategory = useCallback((catId: string) => {
    setSelectedCatId(catId);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem("invictus_ledger_category", catId);
      } catch {}
    }
  }, []);

  // Idle-prefetch hot /money sub-routes so taps open immediately from cache
  useEffect(() => {
    const routes = [
      "/money/new",
      "/money/allowance",
      "/money/budgets",
      "/money/categories",
      "/money/subscriptions",
      "/money/splits",
      "/money/analytics",
    ];
    const run = () => {
      routes.forEach((r) => router.prefetch(r));
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(run, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(run, 400);
    return () => window.clearTimeout(timer);
  }, [router]);

  // Budget preference hydration (memoized to avoid 5 synchronous localStorage reads per render)
  const {
    localUpiBudget,
    localCashBudget,
    localCustomDaily,
    localRollover,
    cashRefillDate,
  } = useMemo(() => {
    if (typeof window === "undefined") {
      return {
        localUpiBudget: 0,
        localCashBudget: 0,
        localCustomDaily: null as number | null,
        localRollover: false,
        cashRefillDate: null as string | null,
      };
    }
    try {
      const rawCustomDaily = localStorage.getItem("invictus_custom_daily_budget");
      return {
        localUpiBudget: Number(localStorage.getItem("invictus_monthly_upi_budget")) || 0,
        localCashBudget: Number(localStorage.getItem("invictus_monthly_cash_budget")) || 0,
        localCustomDaily: rawCustomDaily ? Number(rawCustomDaily) : null,
        localRollover: localStorage.getItem("invictus_budget_rollover_enabled") === "true",
        cashRefillDate: localStorage.getItem("invictus_cash_refilled_at"),
      };
    } catch {
      return {
        localUpiBudget: 0,
        localCashBudget: 0,
        localCustomDaily: null as number | null,
        localRollover: false,
        cashRefillDate: null as string | null,
      };
    }
  }, [budgetPrefs]);

  const baseUpiBudget =
    budgetPrefs?.upiBudget && budgetPrefs.upiBudget > 0
      ? budgetPrefs.upiBudget
      : localUpiBudget > 0
      ? localUpiBudget
      : 8000;
  const baseCashBudget =
    budgetPrefs?.cashBudget !== undefined && budgetPrefs.cashBudget > 0
      ? budgetPrefs.cashBudget
      : localCashBudget > 0
      ? localCashBudget
      : 2000;
  const customDailyBudget = budgetPrefs?.customDailyBudget ?? localCustomDaily;
  const enableRollover = budgetPrefs?.enableRollover ?? localRollover;

  // Authoritative budget math (exact parity with /today)
  const monthlyStats = useMemo(() => {
    return computeMonthlyBudgetStats({
      transactions,
      categories,
      targetMonthKey: effectiveMonthKey,
      baseUpiBudget,
      baseCashBudget,
      enableRollover,
      cashRefillDate,
      currencySymbol,
    });
  }, [
    transactions,
    categories,
    effectiveMonthKey,
    baseUpiBudget,
    baseCashBudget,
    enableRollover,
    cashRefillDate,
    currencySymbol,
  ]);

  const dailyStats = useMemo(() => {
    const refDate = monthlyStats.isCurrentCalendarMonth ? new Date() : activeMonthDate;
    return computeDailyBudgetStats({
      transactions,
      monthlyStats,
      customDailyBudget,
      referenceDate: refDate,
    });
  }, [transactions, monthlyStats, customDailyBudget, activeMonthDate]);

  // Global event listeners — route creation & splits to redesigned sub-pages
  useEffect(() => {
    const onNewExpense = () => {
      soundFX.playPop();
      router.push("/money/new");
    };
    const onExport = () => {
      soundFX.playPop();
      setIsExportOpen(true);
    };
    const onSplit = () => {
      soundFX.playPop();
      router.push("/money/splits");
    };

    window.addEventListener("invictus:money-new-expense", onNewExpense);
    window.addEventListener("invictus:money-export", onExport);
    window.addEventListener("invictus:money-split", onSplit);

    return () => {
      window.removeEventListener("invictus:money-new-expense", onNewExpense);
      window.removeEventListener("invictus:money-export", onExport);
      window.removeEventListener("invictus:money-split", onSplit);
    };
  }, [router]);

  // Android Bank SMS Notification Deep-Link Handler
  useEffect(() => {
    const isSmsAction =
      pendingSmsParam === "1" || Boolean(editSmsParam) || Boolean(importSmsParam);
    if (!isSmsAction) return;

    let isMounted = true;
    (async () => {
      try {
        const pendingItems = await getPendingSmsTransactions();
        if (!isMounted || !pendingItems || pendingItems.length === 0) return;

        const target = sigParam
          ? pendingItems.find((p) => p.dedupSignature === sigParam) || pendingItems[0]
          : pendingItems[0];
        if (!target) return;

        const matched = detectCategoryFromNote(target.merchant, categories);
        const resolvedCategoryId = matched?.categoryId || categories[0]?.id || "cat-food";
        const resolvedCategoryName = matched?.categoryName || "Food & Dining";

        if (importSmsParam) {
          soundFX.playPop();
          await addTxMutation.mutateAsync({
            amount: target.amount,
            type: "expense",
            categoryId: resolvedCategoryId,
            date: target.date || todayStr,
            note: target.merchant,
            paymentMethod: "UPI",
            source: "bank_sms",
            dedupSignature: target.dedupSignature,
            isRecurring: false,
            sourceMetadata: {
              bankName: target.bankName,
              accountMasked: target.accountLast4,
              rawSender: target.rawSender || target.bankName,
            },
          });
          await removePendingSmsTransaction(target.dedupSignature, target.id);
          soundFX.playCompleteChime();
          strobiToast.money(
            `Imported ${currencySymbol}${target.amount.toLocaleString("en-IN")}`,
            { description: `${target.merchant} · ${resolvedCategoryName}` }
          );
        } else {
          soundFX.playPop();
          setEditingTx({
            id: "",
            amount: target.amount,
            type: "expense",
            categoryId: resolvedCategoryId,
            date: target.date || todayStr,
            note: target.merchant,
            paymentMethod: "UPI",
            dedupSignature: target.dedupSignature,
            source: "bank_sms",
          } as Transaction);
          setPendingSmsToRegister({
            dedupSignature: target.dedupSignature,
            pendingId: target.id,
          });
          setIsTxOpen(true);
        }

        if (typeof window !== "undefined") {
          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete("pending_sms");
          cleanUrl.searchParams.delete("edit_sms");
          cleanUrl.searchParams.delete("import_sms");
          cleanUrl.searchParams.delete("sig");
          window.history.replaceState(null, "", cleanUrl.pathname + cleanUrl.search);
        }
      } catch {
        strobiToast.error("Couldn't read pending bank SMS");
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [pendingSmsParam, editSmsParam, importSmsParam, sigParam, categories, addTxMutation, currencySymbol, todayStr]);

  const categoryName = useCallback(
    (id?: string) => {
      if (!id) return "General";
      return categories.find((c) => c.id === id)?.name || "General";
    },
    [categories]
  );

  const monthTransactions = useMemo(() => {
    return transactions
      .filter((tx) => selectedMonth === "all" || tx.date?.startsWith(effectiveMonthKey))
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }, [transactions, selectedMonth, effectiveMonthKey]);

  const incomeTotal = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + Number(t.amount || 0), 0),
    [monthTransactions]
  );
  const expenseTotal = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + Number(t.amount || 0), 0),
    [monthTransactions]
  );

  const spentToday = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "expense" && t.date?.startsWith(todayStr))
        .reduce((s, t) => s + Number(t.amount || 0), 0),
    [transactions, todayStr]
  );

  const baseAllowance = baseUpiBudget + baseCashBudget;
  const available = Math.max(0, baseAllowance + incomeTotal - expenseTotal);
  const { cashAvailable, upiAvailable } = useMemo(() => {
    let cashIn = 0;
    let cashOut = 0;
    let upiIn = 0;
    let upiOut = 0;
    for (const t of monthTransactions) {
      const amt = Number(t.amount || 0);
      if (isCashTransaction(t.paymentMethod)) {
        if (t.type === "income") cashIn += amt;
        else cashOut += amt;
      } else {
        if (t.type === "income") upiIn += amt;
        else upiOut += amt;
      }
    }
    return {
      cashAvailable: Math.max(0, baseCashBudget + cashIn - cashOut),
      upiAvailable: Math.max(0, baseUpiBudget + upiIn - upiOut),
    };
  }, [monthTransactions, baseCashBudget, baseUpiBudget]);
  const safeToday = Math.round((dailyStats.dailyBudgetTarget || monthlyStats.dailySafeToSpend) - spentToday);
  const todayEntries = transactions.filter((t) => t.date?.startsWith(todayStr)).length;

  const filteredTx = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthTransactions.filter((t) => {
      if (filterType !== "all" && t.type !== filterType) return false;
      if (selectedCatId !== "all" && t.categoryId !== selectedCatId) return false;
      if (q) {
        const note = (t.note || "").toLowerCase();
        const cat = categoryName(t.categoryId).toLowerCase();
        if (!note.includes(q) && !cat.includes(q)) return false;
      }
      return true;
    });
  }, [monthTransactions, filterType, selectedCatId, searchQuery, categoryName]);

  const mask = (formatted: string) => (hideBalances ? "••••" : formatted);

  const handleDeleteWithUndo = async (tx: Transaction) => {
    try {
      await deleteTxMutation.mutateAsync(tx.id);
      setDetailTx(null);
      strobiToast.money(`Deleted ${currencySymbol}${Math.round(Number(tx.amount || 0)).toLocaleString("en-IN")}`, {
        description: tx.note || categoryName(tx.categoryId),
        action: {
          label: "Undo",
          onClick: () => {
            addTxMutation.mutate({
              amount: tx.amount,
              type: tx.type,
              categoryId: tx.categoryId,
              date: tx.date,
              note: tx.note,
              paymentMethod: tx.paymentMethod,
              isRecurring: Boolean(tx.isRecurring),
            });
          },
        },
      });
    } catch {
      strobiToast.error("Couldn't delete transaction");
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)] text-ink pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[1040px] px-5 sm:px-8 pt-4 flex flex-col gap-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-3">
          <HeaderProfileActions />
          <div className="hidden lg:block" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                window.dispatchEvent(new CustomEvent("invictus:open-command-palette"));
              }}
              className="hidden lg:inline-flex items-center gap-2 h-10 px-4 rounded-full bg-surface text-ink font-mono text-[12px] font-medium hover:opacity-90 active:scale-95 transition-all cursor-pointer"
            >
              <Search className="size-3.5 text-[#57524C]" />
              <span>⌘K Search</span>
            </button>

            <button
              type="button"
              aria-label="Envelopes and tools"
              onClick={() => {
                soundFX.playPop();
                setIsToolsOpen(true);
              }}
              className="size-10 rounded-full bg-surface flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
            >
              <MoreHorizontal className="size-5 text-ink stroke-[2.2]" />
            </button>
          </div>
        </header>

        {/* Hero Heading + Live Strobi Sticker */}
        <section className="flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <h1 className="font-heading text-[48px] sm:text-[56px] leading-[1.05] tracking-[-0.02em] text-ink">
              <span className="lg:hidden">Money</span>
              <span className="hidden lg:inline">Money &amp; Ledger</span>
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-[13.5px] font-medium text-[#1B1917]/80">
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setIsMonthOpen(true);
                }}
                className="inline-flex items-center gap-1.5 cursor-pointer hover:text-[#1B1917]"
              >
                <span className="size-2 rounded-full bg-[#1B1917]" aria-hidden="true" />
                <span>{monthLabel}</span>
              </button>
              <span className="px-2.5 py-0.5 rounded-full bg-surface font-mono text-[11.5px] font-semibold text-ink">
                Allowance {mask(`${currencySymbol}${baseAllowance.toLocaleString("en-IN")}`)}
              </span>
            </div>
          </div>

          <div className="rotate-6 shrink-0">
            <StrobiCompanion
              size={68}
              state="idle"
              gear="money"
              title="Strobi — Tap for a money tip"
            />
          </div>
        </section>

        {/* Hero Stat Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
          {/* Card 1: Main Account (Gold) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/money/allowance");
            }}
            className="relative rounded-[24px] bg-[var(--pastel-gold)] p-4 sm:p-5 text-left flex flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            <span className="absolute -top-3 right-2.5 size-10 rounded-full bg-surface flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.1)]">
              <span className="size-8 rounded-full bg-[var(--pastel-mint)] flex items-center justify-center">
                <Wallet className="size-4 text-ink stroke-[2.2]" />
              </span>
            </span>
            <div className="pr-8">
              <p className="text-[16px] font-semibold text-ink leading-tight">
                <span className="lg:hidden">Available</span>
                <span className="hidden lg:inline">Total balance</span>
              </p>
              <p className="text-[12.5px] text-[#1B1917]/70 mt-0.5">
                {hideBalances
                  ? "Hidden"
                  : `+${currencySymbol}${Math.round(incomeTotal).toLocaleString("en-IN")} · -${currencySymbol}${Math.round(expenseTotal).toLocaleString("en-IN")}`}
              </p>
            </div>
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="font-heading text-[34px] sm:text-[40px] leading-none text-ink tabular-nums">
                  {mask(`${currencySymbol}${Math.round(available).toLocaleString("en-IN")}`)}
                </p>
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={hideBalances ? "Show balances" : "Hide balances"}
                  onClick={(e) => {
                    e.stopPropagation();
                    soundFX.playPop();
                    setHideBalances((v) => !v);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      setHideBalances((v) => !v);
                    }
                  }}
                  className="size-8 rounded-full bg-surface/55 hover:bg-surface-hover flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {hideBalances ? (
                    <EyeOff className="size-4 text-ink" />
                  ) : (
                    <Eye className="size-4 text-ink" />
                  )}
                </span>
              </div>
              <span className="text-[12.5px] text-[#1B1917]/70">available balance</span>
            </div>
          </button>

          {/* Card 2: Envelopes & tools (White, laptop center) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setIsToolsOpen(true);
            }}
            className="hidden lg:flex relative rounded-[24px] bg-surface p-5 text-left flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            <span className="absolute -top-3 right-2.5 size-10 rounded-full bg-surface flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.1)]">
              <span className="size-8 rounded-full bg-[var(--pastel-sky)] flex items-center justify-center">
                <Mail className="size-4 text-ink stroke-[2.2]" />
              </span>
            </span>
            <div className="pr-8">
              <p className="text-[16px] font-semibold text-ink leading-tight">
                UPI &amp; Cash
              </p>
              <p className="text-[12.5px] text-[#57524C] mt-0.5 tabular-nums">
                {hideBalances
                  ? "Hidden"
                  : `Cash ${currencySymbol}${Math.round(cashAvailable).toLocaleString("en-IN")}`}
              </p>
            </div>
            <div>
              <p className="font-heading text-[34px] leading-none text-ink tabular-nums">
                {mask(`${currencySymbol}${Math.round(upiAvailable).toLocaleString("en-IN")}`)}
              </p>
              <span className="text-[12.5px] text-[#57524C]">UPI left · Tap for tools</span>
            </div>
          </button>

          {/* Card 3: Daily safe pace (White mobile, Sky laptop — exact parity with /today) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/money/budgets");
            }}
            className="relative rounded-[24px] bg-surface lg:bg-[var(--pastel-sky)] p-4 sm:p-5 text-left flex flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            <span className="absolute -top-3 right-2.5 size-10 rounded-full bg-surface flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.1)]">
              <span className="size-8 rounded-full bg-[var(--pastel-gold)] flex items-center justify-center font-heading text-[16px] text-ink">
                {currencySymbol}
              </span>
            </span>
            <div className="pr-8">
              <p className="text-[16px] font-semibold text-ink leading-tight">
                <span className="lg:hidden">Safe pace</span>
                <span className="hidden lg:inline">Daily safe pace</span>
              </p>
              <p className="text-[12.5px] text-[#1B1917]/70 mt-0.5">
                {todayEntries} entries today
              </p>
            </div>
            <div>
              <p className="font-heading text-[34px] sm:text-[40px] leading-none text-ink tabular-nums">
                {mask(`${currencySymbol}${safeToday.toLocaleString("en-IN")}`)}
              </p>
              <span className="text-[12.5px] text-[#1B1917]/70">
                {safeToday >= 0 ? "remaining today guilt-free" : "over daily pace"}
              </span>
            </div>
          </button>
        </section>

        {/* Auto-Detected Pending SMS Transactions (renders only when present) */}
        <PendingSmsTransactionsBanner
          categories={categories}
          onOpenEditModal={(prefill) => {
            setEditingTx({
              id: "",
              amount: prefill.amount,
              type: "expense",
              categoryId: prefill.categoryId || categories[0]?.id || "general",
              date: prefill.date,
              note: prefill.merchant,
              paymentMethod: prefill.paymentMethod,
              dedupSignature: prefill.dedupSignature,
            } as Transaction);
            setPendingSmsToRegister(
              prefill.dedupSignature
                ? { dedupSignature: prefill.dedupSignature }
                : null
            );
            setIsTxOpen(true);
          }}
        />

        {/* Loading Skeleton OR Empty State OR Populated Ledger */}
        {txLoading ? (
          <MoneyLoadingSkeleton />
        ) : monthTransactions.length === 0 ? (
          <section className="flex-1 flex flex-col items-center justify-center text-center py-10 sm:py-16 gap-5">
            <div className="flex items-center justify-center gap-1.5">
              <span className="size-14 rounded-[18px] bg-surface ring-[4px] ring-white sticker-cut flex items-center justify-center -rotate-6 translate-y-1">
                <Receipt className="size-6 text-ink stroke-[2.1]" />
              </span>
              <span className="relative z-10 size-16 rounded-[20px] bg-[var(--pastel-gold)] ring-[4px] ring-white sticker-cut flex items-center justify-center -translate-y-1">
                <Wallet className="size-7 text-ink stroke-[2.1]" />
              </span>
              <span className="size-14 rounded-[18px] bg-[var(--pastel-sky)] ring-[4px] ring-white sticker-cut flex items-center justify-center rotate-6 translate-y-1">
                <PiggyBank className="size-6 text-ink stroke-[2.1]" />
              </span>
            </div>

            <div className="space-y-1.5 max-w-sm">
              <h2 className="font-heading text-[40px] sm:text-[48px] leading-[1.05] tracking-[-0.02em] text-ink">
                No transactions yet.
              </h2>
              <p className="text-[15px] text-[#1B1917]/75">
                Your ledger is spotless for {monthLabel}. Log an expense or income.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 w-full max-w-xs sm:max-w-none pt-1">
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  router.push("/money/new");
                }}
                className="h-13 sm:h-12 px-7 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <Plus className="size-4.5 stroke-[2.4]" />
                <span>Log first expense</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  router.push("/money/categories");
                }}
                className="h-13 sm:h-12 px-7 rounded-full bg-surface text-ink text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <Tag className="size-4.5 stroke-[2.2]" />
                <span>Envelopes &amp; Ledger</span>
              </button>
            </div>
          </section>
        ) : (
          <div className="space-y-4">
            {/* Search Pill */}
            <div className="relative">
              <Search className="size-4 text-[#8E877E] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search merchant, note, or category…"
                className="w-full h-11 rounded-full bg-surface pl-11 pr-4 text-[14px] font-medium text-ink placeholder:text-[#8E877E] outline-none shadow-[0_2px_8px_rgba(23,21,19,0.04)]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(["all", "expense", "income"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      setFilterType(t);
                    }}
                    className={cn(
                      "h-9 px-3.5 rounded-full text-[12.5px] font-semibold capitalize cursor-pointer transition-colors shrink-0",
                      filterType === t ? "bg-[#1B1917] text-white" : "bg-surface text-ink"
                    )}
                  >
                    {t}
                  </button>
                ))}
                {categories.slice(0, 4).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      handleSelectCategory(selectedCatId === cat.id ? "all" : cat.id);
                    }}
                    className={cn(
                      "h-9 px-3 rounded-full text-[12px] font-medium cursor-pointer transition-colors shrink-0",
                      selectedCatId === cat.id
                        ? "bg-[#1B1917] text-white"
                        : "bg-surface/75 text-ink"
                    )}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  router.push("/money/new");
                }}
                className="h-9 px-3.5 rounded-full bg-[#1B1917] text-white text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="size-3.5 stroke-[2.5]" />
                <span>Entry</span>
              </button>
            </div>

            {/* Clean Tappable Ledger Rows -> opens receipt detail modal (safe delete with Undo) */}
            <div className="space-y-2.5">
              {filteredTx.map((tx) => {
                const isIncome = tx.type === "income";
                const cat = categories.find((c) => c.id === tx.categoryId);
                const catName = cat?.name || categoryName(tx.categoryId);
                const badge = getPastelBadgeStyle(cat?.color || (isIncome ? "mint" : "coral"));
                const methodLabel =
                  tx.paymentMethod?.toLowerCase() === "cash"
                    ? "Cash"
                    : (tx.paymentMethod || "UPI").toUpperCase();
                const shortDate = formatLedgerDateShort(tx.date);

                return (
                  <button
                    key={tx.id}
                    type="button"
                    aria-label={`${tx.note || catName}, ${catName}, ${methodLabel}, ${shortDate}`}
                    onClick={() => {
                      soundFX.playPop();
                      setDetailTx(tx);
                    }}
                    className="w-full rounded-[22px] bg-surface px-4 py-3.5 flex items-center justify-between gap-3 text-left shadow-[0_2px_8px_rgba(23,21,19,0.04)] hover:bg-surface-hover active:scale-[0.99] transition-all cursor-pointer group"
                  >
                    <span className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className="size-10 rounded-full flex items-center justify-center shrink-0"
                        style={{ backgroundColor: badge.bg, color: badge.ink }}
                      >
                        <CategoryIcon name={cat?.icon} className="size-4.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold text-ink truncate">
                          {tx.note || catName}
                        </span>
                        <span className="block text-[12.5px] text-[#57524C] dark:text-[#C4BDB3] mt-0.5 truncate">
                          {methodLabel}
                          {shortDate ? ` · ${shortDate}` : ""}
                        </span>
                      </span>
                    </span>

                    <span className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={cn(
                          "font-mono text-[14.5px] font-semibold tabular-nums",
                          isIncome ? "text-[#167A45]" : "text-ink"
                        )}
                      >
                        {mask(
                          `${isIncome ? "+" : "-"}${currencySymbol}${Math.round(
                            Number(tx.amount || 0)
                          ).toLocaleString("en-IN")}`
                        )}
                      </span>
                      <ChevronRight className="size-4 text-[#A39D94] group-hover:text-[#1B1917] transition-colors" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Month Picker Sheet */}
      <BottomSheet open={isMonthOpen} onOpenChange={setIsMonthOpen} title="Select month">
        <div className="space-y-3 py-2">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => handleSelectMonth(format(subMonths(activeMonthDate, 1), "yyyy-MM"))}
              className="size-11 rounded-full bg-surface-recessed flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            >
              <ChevronLeft className="size-5" />
            </button>
            <span className="font-heading text-[24px] text-ink">
              {selectedMonth === "all" ? "All time" : format(activeMonthDate, "MMMM yyyy")}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => handleSelectMonth(format(addMonths(activeMonthDate, 1), "yyyy-MM"))}
              className="size-11 rounded-full bg-surface-recessed flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                handleSelectMonth(currentCalMonthKey);
                setIsMonthOpen(false);
              }}
              className={cn(
                "h-10 rounded-full text-[13px] font-semibold cursor-pointer",
                selectedMonth === currentCalMonthKey
                  ? "bg-[#1B1917] text-[#FAF7F2]"
                  : "bg-surface-recessed text-ink"
              )}
            >
              This month
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                handleSelectMonth("all");
                setIsMonthOpen(false);
              }}
              className={cn(
                "h-10 rounded-full text-[13px] font-semibold cursor-pointer",
                selectedMonth === "all"
                  ? "bg-[#1B1917] text-[#FAF7F2]"
                  : "bg-surface-recessed text-ink"
              )}
            >
              All time
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Envelopes & Tools Sheet */}
      <BottomSheet open={isToolsOpen} onOpenChange={setIsToolsOpen} title="Envelopes & tools">
        <div className="divide-y divide-[#F0ECE6] py-1">
          {[
            { label: "Budget limits", sub: "Monthly allowance & safe pace", icon: Target, bg: "bg-[var(--pastel-mint)]", action: () => router.push("/money/budgets") },
            { label: "Category envelopes", sub: "Caps & starter packs", icon: Tag, bg: "bg-[var(--pastel-gold)]", action: () => router.push("/money/categories") },
            { label: "Subscriptions & reserves", sub: "Recurring bills & savings", icon: Repeat, bg: "bg-[var(--pastel-sky)]", action: () => router.push("/money/subscriptions") },
            { label: "Spend analytics", sub: "Breakdown & velocity", icon: BarChart2, bg: "bg-[var(--pastel-lavender)]", action: () => router.push("/money/analytics") },
            { label: "Who owes who", sub: "Split bills & IOUs", icon: Users, bg: "bg-[var(--pastel-coral)]", action: () => router.push("/money/splits") },
            { label: "Bulk import & OCR scan", sub: "Paste or photograph receipts", icon: Camera, bg: "bg-[var(--pastel-sky)]", action: () => setIsBulkOpen(true) },
            { label: "Move money", sub: "Transfer between envelopes", icon: ArrowRightLeft, bg: "bg-[var(--pastel-mint)]", action: () => setIsMoveOpen(true) },
            { label: "Merchant auto-rules", sub: "Smart category dictionary", icon: Sparkles, bg: "bg-[var(--pastel-lavender)]", action: () => setIsMerchantRulesOpen(true) },
            { label: "Allowance settings", sub: "UPI & cash limits", icon: Settings, bg: "bg-[var(--pastel-butter)]", action: () => router.push("/money/allowance") },
            { label: "Calculator", sub: "Quick split & expense math", icon: Calculator, bg: "bg-[var(--pastel-gold)]", action: () => setIsCalcOpen(true) },
            { label: "Export PDF statement", sub: monthLabel, icon: FileDown, bg: "bg-surface-recessed", action: () => setIsExportOpen(true) },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.label}
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setIsToolsOpen(false);
                  tool.action();
                }}
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-80"
              >
                <span className="flex items-center gap-3">
                  <span className={cn("size-10 rounded-full flex items-center justify-center shrink-0", tool.bg)}>
                    <Icon className="size-4.5 text-ink stroke-[2.2]" />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-ink">{tool.label}</span>
                    <span className="block text-[12.5px] text-[#57524C] mt-0.5">{tool.sub}</span>
                  </span>
                </span>
                <ChevronRight className="size-4.5 text-[#A39D94]" />
              </button>
            );
          })}
        </div>
      </BottomSheet>

      {/* Edit / SMS Prefill Transaction Modal */}
      {isTxOpen && (
        <TransactionFormModal
          open={isTxOpen}
          onOpenChange={(open) => {
            setIsTxOpen(open);
            if (!open) setPendingSmsToRegister(null);
          }}
          categories={categories}
          transactions={transactions}
          initialData={editingTx}
          currencySymbol={currencySymbol}
          onSave={async (payload) => {
            try {
              if (payload.id) {
                await updateTxMutation.mutateAsync({
                  id: payload.id,
                  amount: payload.amount,
                  type: payload.type,
                  categoryId: payload.categoryId,
                  date: payload.date,
                  note: payload.note,
                  paymentMethod: payload.paymentMethod,
                });
                strobiToast.money("Transaction updated");
              } else {
                await addTxMutation.mutateAsync({
                  amount: payload.amount,
                  type: payload.type,
                  categoryId: payload.categoryId,
                  date: payload.date,
                  note: payload.note,
                  paymentMethod: payload.paymentMethod,
                  isRecurring: false,
                });
                if (pendingSmsToRegister) {
                  await removePendingSmsTransaction(
                    pendingSmsToRegister.dedupSignature,
                    pendingSmsToRegister.pendingId
                  );
                  setPendingSmsToRegister(null);
                }
                strobiToast.money("Transaction logged");
              }
            } catch {
              strobiToast.error("Couldn't save transaction");
            }
          }}
        />
      )}

      {/* Receipt Detail Modal (with Edit, Duplicate, and Safe Delete + Undo) */}
      {detailTx && (
        <TransactionDetailModal
          open={!!detailTx}
          onOpenChange={(o) => !o && setDetailTx(null)}
          transaction={detailTx}
          category={categories.find((c) => c.id === detailTx.categoryId) || null}
          categories={categories}
          currencySymbol={currencySymbol}
          onQuickUpdate={async (updates) => {
            const nextTx = { ...detailTx, ...updates };
            setDetailTx(nextTx);
            await updateTxMutation.mutateAsync({ id: detailTx.id, ...updates });
          }}
          onDuplicate={async (tx) => {
            try {
              await addTxMutation.mutateAsync({
                amount: tx.amount,
                type: tx.type,
                categoryId: tx.categoryId,
                date: todayStr,
                note: tx.note,
                paymentMethod: tx.paymentMethod,
                isRecurring: false,
              });
              strobiToast.money("Transaction duplicated");
            } catch {
              strobiToast.error("Couldn't duplicate transaction");
            }
          }}
          onDelete={async (id) => {
            const target = transactions.find((t) => t.id === id) || detailTx;
            if (target) await handleDeleteWithUndo(target);
          }}
        />
      )}

      {isExportOpen && (
        <PDFExportModal
          open={isExportOpen}
          onOpenChange={setIsExportOpen}
          transactions={transactions}
          categories={categories}
          currentMonthKey={effectiveMonthKey}
          currencySymbol={currencySymbol}
        />
      )}

      {isBulkOpen && (
        <BulkExpenseModal
          open={isBulkOpen}
          onOpenChange={setIsBulkOpen}
          categories={categories}
          currencySymbol={currencySymbol}
        />
      )}

      {isMoveOpen && (
        <MoveMoneyModal
          open={isMoveOpen}
          onOpenChange={setIsMoveOpen}
          categories={categories}
          currencySymbol={currencySymbol}
          onExecuteTransfer={async (sourceCatId, destCatId, amt, note) => {
            const label = note || "Envelope transfer";
            try {
              await addTxMutation.mutateAsync({
                amount: amt,
                type: "expense",
                categoryId: sourceCatId,
                date: todayStr,
                note: label,
                isRecurring: false,
              });
              await addTxMutation.mutateAsync({
                amount: amt,
                type: "income",
                categoryId: destCatId,
                date: todayStr,
                note: label,
                isRecurring: false,
              });
              strobiToast.money(`Transferred ${currencySymbol}${amt.toLocaleString("en-IN")}`);
            } catch {
              strobiToast.error("Couldn't complete transfer");
            }
          }}
        />
      )}

      {isMerchantRulesOpen && (
        <LearnedMerchantDictionaryModal
          open={isMerchantRulesOpen}
          onOpenChange={setIsMerchantRulesOpen}
          categories={categories}
        />
      )}

      {isCalcOpen && (
        <NeobrutalistCalculator
          open={isCalcOpen}
          onOpenChange={setIsCalcOpen}
          hideFloatingTrigger={true}
        />
      )}
    </div>
  );
}

export default function MoneyPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)]" />}>
      <MoneyPageContent />
    </Suspense>
  );
}

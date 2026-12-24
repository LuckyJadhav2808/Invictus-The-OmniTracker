"use client";

import { useState, useMemo, useEffect } from "react";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { type Transaction, type Category } from "@/types";
import { Download, Printer, Check, ChevronDown, ChevronUp, Banknote } from "lucide-react";
import { format, subDays, parseISO } from "date-fns";
import { strobiToast } from "@/lib/utils/toasts";
import { soundFX } from "@/components/shared/SoundFX";
import { confettiBurst } from "@/lib/ui/confetti-burst";
import { cn } from "@/lib/utils";
import {
  generateEnterpriseVectorPDF,
  computeStatementSummary,
} from "@/lib/utils/vector-pdf-engine";
import { isCashTransaction } from "@/lib/utils/budget-rollover";
import { CategoryIcon } from "@/components/money/MoneyQuickActionsAndCards";

interface PDFExportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transactions: Transaction[];
  categories: Category[];
  currentMonthKey: string;
  currencySymbol?: string;
  userName?: string;
}

const RANGE_OPTIONS = [
  { id: "current_month" as const, label: "This Month" },
  { id: "last_30" as const, label: "30 Days" },
  { id: "all_time" as const, label: "All Time" },
];

export function PDFExportModal({
  open,
  onOpenChange,
  transactions,
  categories,
  currentMonthKey,
  currencySymbol = "₹",
  userName = "Invictus User",
}: PDFExportModalProps) {
  const [rangeMode, setRangeMode] = useState<"current_month" | "last_30" | "all_time">("current_month");
  const [isGenerating, setIsGenerating] = useState(false);
  const [manualDownloadUrl, setManualDownloadUrl] = useState<string | null>(null);

  const [includeCashExpenses, setIncludeCashExpenses] = useState(true);
  const [selectedCashTxIds, setSelectedCashTxIds] = useState<Set<string>>(new Set());
  const [isCashListExpanded, setIsCashListExpanded] = useState(false);

  const { filteredTxs, periodLabel } = useMemo(() => {
    const today = new Date();
    const activeKey =
      currentMonthKey && currentMonthKey !== "all" ? currentMonthKey : format(today, "yyyy-MM");

    if (rangeMode === "current_month") {
      let monthLabel = "CURRENT MONTH";
      try {
        monthLabel = format(parseISO(`${activeKey}-01`), "MMMM yyyy").toUpperCase();
      } catch {}
      const txs = transactions.filter((t) => t.date && t.date.startsWith(activeKey));
      return { filteredTxs: txs, periodLabel: monthLabel };
    }

    if (rangeMode === "last_30") {
      const cutoffStr = format(subDays(today, 30), "yyyy-MM-dd");
      const txs = transactions.filter((t) => {
        const dKey = t.date ? t.date.split("T")[0] : format(today, "yyyy-MM-dd");
        return dKey >= cutoffStr;
      });
      return { filteredTxs: txs, periodLabel: "LAST 30 DAYS" };
    }

    return { filteredTxs: transactions, periodLabel: "ALL TIME" };
  }, [rangeMode, currentMonthKey, transactions]);

  const cashTxs = useMemo(
    () => filteredTxs.filter((t) => isCashTransaction(t.paymentMethod)),
    [filteredTxs]
  );
  const onlineTxs = useMemo(
    () => filteredTxs.filter((t) => !isCashTransaction(t.paymentMethod)),
    [filteredTxs]
  );

  useEffect(() => {
    setSelectedCashTxIds(new Set(cashTxs.map((t) => t.id)));
  }, [cashTxs]);

  const finalExportTxs = useMemo(() => {
    if (!includeCashExpenses) return onlineTxs;
    const approvedCash = cashTxs.filter((t) => selectedCashTxIds.has(t.id));
    return [...onlineTxs, ...approvedCash].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }, [includeCashExpenses, onlineTxs, cashTxs, selectedCashTxIds]);

  const summary = useMemo(
    () => computeStatementSummary(finalExportTxs, categories),
    [finalExportTxs, categories]
  );

  const toggleSelectAllCash = () => {
    if (selectedCashTxIds.size === cashTxs.length) {
      setSelectedCashTxIds(new Set());
    } else {
      setSelectedCashTxIds(new Set(cashTxs.map((t) => t.id)));
    }
  };

  const toggleCashTxId = (id: string) => {
    setSelectedCashTxIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSaveAsPDF = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsGenerating(true);

    const safeLabel = periodLabel.replace(/[^a-zA-Z0-9_-]/g, "_");
    const filename = `Invictus_Statement_${safeLabel}.pdf`;

    try {
      const result = generateEnterpriseVectorPDF({
        transactions: finalExportTxs,
        categories,
        periodLabel,
        currencySymbol,
        userName,
        filename,
      });

      if (result && "blobUrl" in result && typeof result.blobUrl === "string") {
        setManualDownloadUrl(result.blobUrl);
      }

      soundFX.playPop();
      confettiBurst();
      strobiToast.money("PDF statement downloaded", {
        description: `${finalExportTxs.length} entries · ${periodLabel}`,
      });

      setTimeout(() => {
        onOpenChange(false);
        setIsGenerating(false);
      }, 450);
    } catch {
      strobiToast.error("Couldn't generate PDF — try Print instead.");
      setIsGenerating(false);
    }
  };

  const handlePrintDirect = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onOpenChange(false);
    setTimeout(() => window.print(), 150);
  };

  const fmtCompact = (val: number) =>
    `${currencySymbol}${Math.round(Math.abs(val)).toLocaleString("en-IN")}`;

  return (
    <ResponsiveFormContainer
      open={open}
      onOpenChange={onOpenChange}
      title="Export Statement"
      description="Crisp vector PDF ready to save or share"
      maxWidth="sm:max-w-lg"
    >
      <div className="space-y-4 pt-1">
        {/* 3-Pill Range Switcher */}
        <div className="grid grid-cols-3 p-1 rounded-full bg-[#EFECE6] dark:bg-[#262421] gap-1">
          {RANGE_OPTIONS.map((opt) => {
            const active = rangeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setRangeMode(opt.id);
                }}
                className={cn(
                  "h-9 rounded-full text-[13px] font-semibold transition-all cursor-pointer",
                  active
                    ? "bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F7F4EE] dark:text-[#141210]"
                    : "text-[#6F6A62] dark:text-[#C4BDB3] hover:text-ink"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Live Statement Preview Card */}
        <div className="rounded-[24px] bg-[#FAF7F2] dark:bg-[#24211E] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[#6F6A62] dark:text-[#C4BDB3] tracking-[0.02em]">
              {periodLabel}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-surface text-ink font-mono text-[11px] font-semibold tabular-nums">
              {finalExportTxs.length} {finalExportTxs.length === 1 ? "entry" : "entries"}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-[18px] bg-[#EBF7EE] dark:bg-[#1C2C22] p-3">
              <p className="text-[11px] font-medium text-[#1D6B42] dark:text-[#8AD4A0]">Income</p>
              <p className="text-[16px] font-bold text-[#1D6B42] dark:text-[#8AD4A0] tabular-nums mt-0.5">
                +{fmtCompact(summary.income)}
              </p>
            </div>
            <div className="rounded-[18px] bg-[#FDEEEC] dark:bg-[#311F1E] p-3">
              <p className="text-[11px] font-medium text-[#B42318] dark:text-[#F2A597]">Expenses</p>
              <p className="text-[16px] font-bold text-[#B42318] dark:text-[#F2A597] tabular-nums mt-0.5">
                -{fmtCompact(summary.expense)}
              </p>
            </div>
            <div className="rounded-[18px] bg-surface p-3">
              <p className="text-[11px] font-medium text-[#6F6A62] dark:text-[#C4BDB3]">Net</p>
              <p
                className={cn(
                  "text-[16px] font-bold tabular-nums mt-0.5",
                  summary.net >= 0 ? "text-ink" : "text-[#B42318] dark:text-[#F2A597]"
                )}
              >
                {summary.net >= 0 ? "+" : "-"}
                {fmtCompact(summary.net)}
              </p>
            </div>
          </div>

          {/* Top 3 Categories Mini Breakdown */}
          {summary.topExpenseCategories.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {summary.topExpenseCategories.slice(0, 3).map((cat) => (
                <div key={cat.id} className="flex items-center gap-2 text-[12px]">
                  <span className="text-ink font-medium truncate w-28">{cat.name}</span>
                  <div className="flex-1 h-1.5 rounded-full bg-[#EFECE6] dark:bg-[#312E2A] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#E6BA62]"
                      style={{ width: `${Math.max(4, cat.pct)}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-[#6F6A62] dark:text-[#C4BDB3] tabular-nums w-10 text-right">
                    {cat.pct}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cash Filter Bar */}
        {cashTxs.length > 0 && (
          <div className="rounded-[20px] bg-[#FAF7F2] dark:bg-[#24211E] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="size-8 rounded-full bg-[var(--pastel-mint)] flex items-center justify-center shrink-0">
                  <Banknote className="size-4 text-[#141210]" />
                </span>
                <div>
                  <span className="text-[13px] font-semibold text-ink block leading-tight">
                    Include cash entries
                  </span>
                  <span className="text-[11px] font-mono text-[#6F6A62] dark:text-[#C4BDB3]">
                    {includeCashExpenses ? `${selectedCashTxIds.size} of ${cashTxs.length}` : `${cashTxs.length} excluded`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setIncludeCashExpenses((v) => !v);
                }}
                className={cn(
                  "h-8 px-3.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer",
                  includeCashExpenses
                    ? "bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F7F4EE] dark:text-[#141210]"
                    : "bg-surface text-[#6F6A62]"
                )}
              >
                {includeCashExpenses ? "On" : "Off"}
              </button>
            </div>

            {includeCashExpenses && (
              <div className="space-y-2 pt-2 border-t border-[#EBE6DE] dark:border-white/10">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setIsCashListExpanded((v) => !v)}
                    className="text-[12px] font-semibold text-ink inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>
                      Pick cash items ({selectedCashTxIds.size}/{cashTxs.length})
                    </span>
                    {isCashListExpanded ? (
                      <ChevronUp className="size-3.5" />
                    ) : (
                      <ChevronDown className="size-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      toggleSelectAllCash();
                    }}
                    className="text-[11.5px] font-semibold text-[#6F6A62] hover:text-ink underline underline-offset-2 cursor-pointer"
                  >
                    {selectedCashTxIds.size === cashTxs.length ? "Clear all" : "Select all"}
                  </button>
                </div>

                {isCashListExpanded && (
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                    {cashTxs.map((tx) => {
                      const isChecked = selectedCashTxIds.has(tx.id);
                      const cat = categories.find((c) => c.id === tx.categoryId);
                      return (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => {
                            soundFX.playPop();
                            toggleCashTxId(tx.id);
                          }}
                          aria-pressed={isChecked}
                          className={cn(
                            "w-full text-left px-3 py-2 rounded-[14px] flex items-center justify-between gap-2 cursor-pointer transition-all",
                            isChecked ? "bg-surface" : "bg-surface/50 opacity-60"
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={cn(
                                "size-5 rounded-full flex items-center justify-center shrink-0 transition-colors",
                                isChecked
                                  ? "bg-[#1B1917] text-[#FAF7F2]"
                                  : "border-2 border-[#1B1917]/25"
                              )}
                            >
                              {isChecked && <Check className="size-3 stroke-[3]" />}
                            </span>
                            <CategoryIcon name={cat?.icon} className="size-3.5 shrink-0 text-ink" />
                            <span className="text-[12.5px] font-medium text-ink truncate">
                              {tx.note || cat?.name || "Expense"}
                            </span>
                          </div>

                          <span className="text-[12.5px] font-mono font-semibold text-ink tabular-nums shrink-0">
                            {fmtCompact(Number(tx.amount || 0))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Primary Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={isGenerating || finalExportTxs.length === 0}
            onClick={handleSaveAsPDF}
            className="h-12 w-full rounded-full bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F7F4EE] dark:text-[#141210] text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
          >
            <Download className="size-4" />
            <span>{isGenerating ? "Generating…" : "Download PDF"}</span>
          </button>

          <button
            type="button"
            onClick={handlePrintDirect}
            className="h-12 w-full rounded-full bg-[var(--pastel-gold)] text-[#141210] text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Printer className="size-4" />
            <span>Print</span>
          </button>
        </div>

        {manualDownloadUrl && (
          <p className="text-center">
            <a
              href={manualDownloadUrl}
              download={`Invictus_Statement_${periodLabel.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`}
              className="text-[12px] font-semibold text-ink underline underline-offset-2"
            >
              Tap here if the download didn&apos;t start
            </a>
          </p>
        )}
      </div>
    </ResponsiveFormContainer>
  );
}

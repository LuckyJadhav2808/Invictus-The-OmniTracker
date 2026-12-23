import { useState, useMemo, useEffect } from "react";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { NeobrutalistPDFStatement } from "@/components/money/NeobrutalistPDFStatement";
import { NeobrutalistSelect } from "@/components/shared/NeobrutalistSelect";
import { type Transaction, type Category } from "@/types";
import { Download, Printer, Check, ChevronDown, ChevronUp, Banknote } from "lucide-react";
import { format, subDays, parseISO } from "date-fns";
import { strobiToast, toast } from "@/lib/utils/toasts";
import { soundFX } from "@/components/shared/SoundFX";
import { confettiBurst } from "@/lib/ui/confetti-burst";
import { cn } from "@/lib/utils";
import { exportElementToPDF } from "@/lib/utils/pdf-exporter";
import { generateEnterpriseVectorPDF } from "@/lib/utils/vector-pdf-engine";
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
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [manualDownloadUrl, setManualDownloadUrl] = useState<string | null>(null);

  const [includeCashExpenses, setIncludeCashExpenses] = useState(true);
  const [selectedCashTxIds, setSelectedCashTxIds] = useState<Set<string>>(new Set());
  const [isCashListExpanded, setIsCashListExpanded] = useState(false);

  const { filteredTxs, periodLabel } = useMemo(() => {
    const today = new Date();
    const activeKey =
      currentMonthKey && currentMonthKey !== "all" ? currentMonthKey : format(today, "yyyy-MM");

    if (rangeMode === "current_month") {
      let monthLabel = "CURRENT MONTH STATEMENT";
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
      return { filteredTxs: txs, periodLabel: "LAST 30 DAYS STATEMENT" };
    }

    return { filteredTxs: transactions, periodLabel: "FULL ALL-TIME STATEMENT" };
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
    toast.info("Generating PDF statement…");

    await new Promise((resolve) => setTimeout(resolve, 60));

    const safeLabel = periodLabel.replace(/[^a-zA-Z0-9_-]/g, "_");
    const filename = `Invictus_Ledger_${safeLabel}.pdf`;

    try {
      await exportElementToPDF("invictus-pdf-statement", filename);
      soundFX.playPop();
      confettiBurst();
      strobiToast.money("PDF statement downloaded");

      setTimeout(() => {
        onOpenChange(false);
        setIsGenerating(false);
      }, 650);
    } catch {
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
        strobiToast.money("PDF statement downloaded");

        setTimeout(() => {
          onOpenChange(false);
          setIsGenerating(false);
        }, 650);
      } catch {
        strobiToast.error("Couldn't generate PDF — try Print instead.");
        setIsGenerating(false);
      }
    }
  };

  const handlePrintDirect = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toast.dismiss();
    onOpenChange(false);
    setTimeout(() => window.print(), 150);
  };

  return (
    <ResponsiveFormContainer
      open={open}
      onOpenChange={onOpenChange}
      title="Export Statement"
      description={`${finalExportTxs.length} entries ready for PDF or print`}
      maxWidth="sm:max-w-2xl"
    >
      <div className="space-y-4 pt-1">
        {/* Clean 1-Tap Action Card */}
        <div className="rounded-[24px] bg-[#FAF7F2] dark:bg-[#24211E] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#6F6A62]">
              {periodLabel.split(" ")[0]} statement
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white text-[#1B1917] font-mono text-[11px] font-semibold tabular-nums">
              {finalExportTxs.length} records
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleSaveAsPDF}
              className="h-12 w-full rounded-full bg-[#1B1917] text-[#FAF7F2] text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="size-4" />
              <span>{isGenerating ? "Generating…" : `Download PDF`}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintDirect}
              className="h-12 w-full rounded-full bg-[var(--pastel-gold)] text-[#1B1917] text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Printer className="size-4" />
              <span>Print direct</span>
            </button>
          </div>

          {manualDownloadUrl && (
            <p className="text-center">
              <a
                href={manualDownloadUrl}
                download={`Invictus_Ledger_${periodLabel.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`}
                className="text-[12px] font-semibold text-[#1B1917] underline underline-offset-2"
              >
                Click here if the download didn&apos;t start
              </a>
            </p>
          )}
        </div>

        {/* Collapsible Range & Cash Filter */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setShowAdvancedOptions((v) => !v);
            }}
            className="w-full h-11 px-4 rounded-full bg-[#EFECE6] dark:bg-[#24211E] hover:bg-[#E7E2D9] text-[13px] font-semibold text-[#1B1917] dark:text-[#FAF7F2] flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>
              Filter range &amp; cash ·{" "}
              <span className="text-[#6F6A62] font-normal">
                {includeCashExpenses ? "Cash included" : "Online only"}
              </span>
            </span>
            {showAdvancedOptions ? (
              <ChevronUp className="size-4 text-[#6F6A62]" />
            ) : (
              <ChevronDown className="size-4 text-[#6F6A62]" />
            )}
          </button>

          {showAdvancedOptions && (
            <div className="space-y-3 animate-in fade-in duration-150">
              <div className="rounded-[20px] bg-[#FAF7F2] dark:bg-[#24211E] p-3.5 space-y-2">
                <label className="text-[12px] font-semibold text-[#6F6A62] block">
                  Statement range
                </label>
                <NeobrutalistSelect
                  value={rangeMode}
                  onChange={(val) => setRangeMode(val as "current_month" | "last_30" | "all_time")}
                  options={[
                    {
                      value: "current_month",
                      label: `Current month (${currentMonthKey === "all" ? format(new Date(), "yyyy-MM") : currentMonthKey})`,
                    },
                    { value: "last_30", label: "Last 30 days" },
                    { value: "all_time", label: `All time (${transactions.length} entries)` },
                  ]}
                />
              </div>

              <div className="rounded-[20px] bg-[#FAF7F2] dark:bg-[#24211E] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="size-9 rounded-full bg-[var(--pastel-mint)] flex items-center justify-center shrink-0">
                      <Banknote className="size-4 text-[#1B1917]" />
                    </span>
                    <div>
                      <span className="text-[13.5px] font-semibold text-[#1B1917] dark:text-[#FAF7F2] block leading-tight">
                        Include cash expenses
                      </span>
                      <span className="text-[11.5px] font-mono text-[#6F6A62]">
                        {cashTxs.length} cash entries in range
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
                        ? "bg-[#1B1917] text-[#FAF7F2]"
                        : "bg-white text-[#6F6A62]"
                    )}
                  >
                    {includeCashExpenses ? "Included" : "Hidden"}
                  </button>
                </div>

                {includeCashExpenses && cashTxs.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#EBE6DE]">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setIsCashListExpanded((v) => !v)}
                        className="text-[12px] font-semibold text-[#1B1917] inline-flex items-center gap-1 cursor-pointer"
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
                        className="text-[11.5px] font-semibold text-[#6F6A62] hover:text-[#1B1917] underline underline-offset-2 cursor-pointer"
                      >
                        {selectedCashTxIds.size === cashTxs.length ? "Clear all" : "Select all"}
                      </button>
                    </div>

                    {isCashListExpanded && (
                      <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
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
                                "w-full text-left px-3 py-2.5 rounded-[16px] flex items-center justify-between gap-2 cursor-pointer transition-all",
                                isChecked ? "bg-white" : "bg-white/50 opacity-65"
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
                                <CategoryIcon name={cat?.icon} className="size-4 shrink-0 text-[#1B1917]" />
                                <div className="min-w-0">
                                  <span className="text-[13px] font-semibold text-[#1B1917] block truncate leading-tight">
                                    {tx.note || cat?.name || "Expense"}
                                  </span>
                                  <span className="text-[11px] font-mono text-[#6F6A62] block leading-tight">
                                    {tx.date ? format(parseISO(tx.date), "MMM d") : ""}
                                  </span>
                                </div>
                              </div>

                              <span className="text-[13px] font-mono font-semibold text-[#1B1917] tabular-nums shrink-0">
                                {currencySymbol}
                                {Math.round(Number(tx.amount || 0)).toLocaleString()}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Live Statement Preview (mounted for crisp PDF DOM snapshot) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1 text-[11.5px] font-mono text-[#6F6A62]">
            <span>Preview ({finalExportTxs.length})</span>
            <span>
              {includeCashExpenses
                ? `${onlineTxs.length} online · ${selectedCashTxIds.size} cash`
                : `${onlineTxs.length} online`}
            </span>
          </div>

          <div className="rounded-[20px] overflow-hidden shadow-[0_4px_16px_rgba(27,25,23,0.06)]">
            <NeobrutalistPDFStatement
              transactions={finalExportTxs}
              categories={categories}
              periodLabel={periodLabel}
              currencySymbol={currencySymbol}
              userName={userName}
            />
          </div>
        </div>
      </div>
    </ResponsiveFormContainer>
  );
}

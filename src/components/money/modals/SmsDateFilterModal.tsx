"use client";

import { useState, useMemo } from "react";
import { format, subDays, startOfMonth, startOfDay, endOfDay } from "date-fns";
import {
  Calendar,
  X,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  Clock,
} from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import { strobiToast } from "@/lib/utils/toasts";
import {
  syncRecentBankSms,
  type SmsDatePreset,
  type SyncSmsResult,
} from "@/lib/sms/sms-sync-service";
import { type Category, type Transaction } from "@/types";
import { useBulkAddTransactions, useAddCategory } from "@/lib/queries/money";

interface SmsDateFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  transactions: Transaction[];
  onScanComplete?: (result: SyncSmsResult) => void;
}

export function SmsDateFilterModal({
  isOpen,
  onClose,
  categories,
  transactions,
  onScanComplete,
}: SmsDateFilterModalProps) {
  const [selectedPreset, setSelectedPreset] = useState<SmsDatePreset>(
    "today_and_yesterday"
  );
  const todayStr = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
  const [customStartDate, setCustomStartDate] = useState(
    format(subDays(new Date(), 2), "yyyy-MM-dd")
  );
  const [customEndDate, setCustomEndDate] = useState(todayStr);
  const [isScanning, setIsScanning] = useState(false);
  const [lastResult, setLastResult] = useState<SyncSmsResult | null>(null);

  const bulkAddMutation = useBulkAddTransactions();
  const addCategoryMutation = useAddCategory();

  const computedRange = useMemo(() => {
    const now = new Date();
    const safeFutureBuffer = 12 * 60 * 60 * 1000;

    if (selectedPreset === "today_and_yesterday") {
      const yesterday = subDays(now, 1);
      return {
        startTime: startOfDay(yesterday).getTime(),
        endTime: now.getTime() + safeFutureBuffer,
        label: "Today & Yesterday",
      };
    }
    if (selectedPreset === "today") {
      const start = startOfDay(now).getTime();
      return {
        startTime: Math.max(0, start - 2 * 60 * 60 * 1000),
        endTime: now.getTime() + safeFutureBuffer,
        label: "Today",
      };
    }
    if (selectedPreset === "yesterday") {
      const yesterday = subDays(now, 1);
      return {
        startTime: startOfDay(yesterday).getTime(),
        endTime: endOfDay(yesterday).getTime(),
        label: "Yesterday",
      };
    }
    if (selectedPreset === "past_7_days") {
      return {
        startTime: subDays(now, 7).getTime(),
        endTime: now.getTime() + safeFutureBuffer,
        label: "Past 7 Days",
      };
    }
    if (selectedPreset === "this_month") {
      return {
        startTime: startOfMonth(now).getTime(),
        endTime: now.getTime() + safeFutureBuffer,
        label: "This Month",
      };
    }
    const start = new Date(customStartDate + "T00:00:00").getTime();
    const end = new Date(customEndDate + "T23:59:59.999").getTime();
    return {
      startTime: isNaN(start) ? startOfDay(now).getTime() : start,
      endTime: isNaN(end)
        ? now.getTime() + safeFutureBuffer
        : Math.max(start, end),
      label: `${customStartDate} → ${customEndDate}`,
    };
  }, [selectedPreset, customStartDate, customEndDate]);

  if (!isOpen) return null;

  const handleScan = async () => {
    setIsScanning(true);
    soundFX.play("click");
    setLastResult(null);

    try {
      const result = await syncRecentBankSms(categories, transactions, {
        startTime: computedRange.startTime,
        endTime: computedRange.endTime,
        addCategoryFn: addCategoryMutation.mutateAsync,
      });

      setLastResult(result);

      if (result.transactions.length > 0) {
        soundFX.play("celebrate");
        await bulkAddMutation.mutateAsync(result.transactions);
        strobiToast.money(
          `Imported ${result.transactions.length} transactions`,
          {
            description: `Scanned ${result.scannedCount} SMS from ${computedRange.label}.`,
            expression: "celebrate",
          }
        );
      } else {
        soundFX.play("pop");
        strobiToast.money("Ledger up to date", {
          description: `Checked ${result.scannedCount} SMS (${computedRange.label}). Nothing new.`,
        });
      }

      if (onScanComplete) {
        onScanComplete(result);
      }
    } catch (err: unknown) {
      soundFX.play("error");
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to scan SMS for selected dates";
      strobiToast.error(msg);
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#1B1A18] rounded-[28px] w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#ECE7DF] dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-[14px] bg-[var(--pastel-mint)] flex items-center justify-center text-[#141210]">
              <Calendar className="size-4.5" />
            </div>
            <div>
              <h3 className="text-[16px] font-semibold text-[#1B1917] dark:text-[#F4EFE6]">
                SMS Date Scanner
              </h3>
              <p className="text-[12px] text-[#57524C] dark:text-[#B3ACA2]">
                Scan bank alerts for any date window
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.play("click");
              onClose();
            }}
            aria-label="Close scanner"
            className="size-9 rounded-full bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#57524C] dark:text-[#B3ACA2] block px-1">
              Date Window
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: "today_and_yesterday", label: "Today & Yest.", desc: "48 hrs · Recommended" },
                  { id: "today", label: "Today", desc: "Since midnight" },
                  { id: "yesterday", label: "Yesterday", desc: "Full 24 hrs" },
                  { id: "past_7_days", label: "Past 7 Days", desc: "Last week" },
                  { id: "this_month", label: "This Month", desc: "1st to now" },
                  { id: "custom", label: "Custom", desc: "Pick dates" },
                ] as const
              ).map((preset) => {
                const isSelected = selectedPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      soundFX.play("pop");
                      setSelectedPreset(preset.id);
                    }}
                    className={cn(
                      "p-3 rounded-[16px] text-left transition-all cursor-pointer active:scale-[0.98]",
                      isSelected
                        ? "bg-[var(--pastel-mint)] text-[#141210]"
                        : "bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] hover:bg-[#F3EFE8] dark:hover:bg-[#302D2A]"
                    )}
                  >
                    <div className="text-[13px] font-semibold leading-tight">
                      {preset.label}
                    </div>
                    <div
                      className={cn(
                        "text-[10.5px] mt-0.5",
                        isSelected
                          ? "text-[#141210]/75"
                          : "text-[#57524C] dark:text-[#B3ACA2]"
                      )}
                    >
                      {preset.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedPreset === "custom" && (
            <div className="p-3.5 bg-[#FAF7F2] dark:bg-[#262422] rounded-[18px] space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-mono uppercase text-[#57524C] dark:text-[#B3ACA2] block">
                    From
                  </span>
                  <input
                    type="date"
                    value={customStartDate}
                    max={customEndDate || todayStr}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="w-full h-10 px-3 text-[13px] font-mono bg-white dark:bg-[#1B1A18] text-[#1B1917] dark:text-[#F4EFE6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#1B1917] dark:focus:ring-[var(--pastel-mint)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-mono uppercase text-[#57524C] dark:text-[#B3ACA2] block">
                    To
                  </span>
                  <input
                    type="date"
                    value={customEndDate}
                    min={customStartDate}
                    max={todayStr}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="w-full h-10 px-3 text-[13px] font-mono bg-white dark:bg-[#1B1A18] text-[#1B1917] dark:text-[#F4EFE6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#1B1917] dark:focus:ring-[var(--pastel-mint)]"
                  />
                </label>
              </div>
            </div>
          )}

          <div className="p-3 rounded-[14px] bg-[#FAF7F2] dark:bg-[#262422] flex items-center justify-between text-[12px] font-mono">
            <span className="text-[#57524C] dark:text-[#B3ACA2] flex items-center gap-1.5">
              <Clock className="size-3.5" />
              <span>Span</span>
            </span>
            <span className="font-semibold text-[#1B1917] dark:text-[#F4EFE6] truncate ml-2">
              {format(new Date(computedRange.startTime), "MMM d")} →{" "}
              {format(new Date(Math.min(computedRange.endTime, Date.now())), "MMM d")}
            </span>
          </div>

          {lastResult && (
            <div className="p-3.5 bg-[var(--pastel-mint)]/20 rounded-[18px] space-y-2.5">
              <div className="flex items-center gap-1.5 text-[#1B1917] dark:text-[#F4EFE6] font-semibold text-[13px]">
                <CheckCircle2 className="size-4 text-[#2F855A] dark:text-[#8AD4A0] shrink-0" />
                <span>Scan Report · {computedRange.label}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-[12px] bg-white dark:bg-[#1B1A18]">
                  <div className="text-[10px] text-[#57524C] dark:text-[#B3ACA2] font-mono uppercase">
                    Read
                  </div>
                  <div className="text-[18px] font-heading text-[#1B1917] dark:text-[#F4EFE6] tabular-nums">
                    {lastResult.scannedCount}
                  </div>
                </div>
                <div className="p-2 rounded-[12px] bg-white dark:bg-[#1B1A18]">
                  <div className="text-[10px] text-[#57524C] dark:text-[#B3ACA2] font-mono uppercase">
                    Debits
                  </div>
                  <div className="text-[18px] font-heading text-[#1B1917] dark:text-[#F4EFE6] tabular-nums">
                    {lastResult.parsedCount}
                  </div>
                </div>
                <div className="p-2 rounded-[12px] bg-white dark:bg-[#1B1A18]">
                  <div className="text-[10px] text-[#2F855A] dark:text-[#8AD4A0] font-mono uppercase">
                    Saved
                  </div>
                  <div className="text-[18px] font-heading text-[#2F855A] dark:text-[#8AD4A0] tabular-nums">
                    {lastResult.savedCount}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-start gap-2 p-3 bg-[#FAF7F2] dark:bg-[#262422] rounded-[14px] text-[11.5px] text-[#57524C] dark:text-[#B3ACA2]">
            <ShieldCheck className="size-4 text-[#2F855A] dark:text-[#8AD4A0] shrink-0 mt-0.5" />
            <p>
              100% on-device parser. Personal chats and OTPs are ignored with zero cloud upload.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[#ECE7DF] dark:border-white/10 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-5 rounded-full bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] font-semibold text-[13.5px] cursor-pointer active:scale-95 transition-transform"
          >
            Close
          </button>

          <button
            type="button"
            disabled={isScanning}
            onClick={handleScan}
            className="h-11 px-5 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[13.5px] flex items-center gap-2 cursor-pointer active:scale-95 transition-transform disabled:opacity-50"
          >
            <RefreshCw className={cn("size-4 shrink-0", isScanning && "animate-spin")} />
            <span>{isScanning ? "Scanning..." : "Scan & Import"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

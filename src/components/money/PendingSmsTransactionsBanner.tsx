"use client";

import { useState, useEffect, useCallback } from "react";
import { soundFX } from "@/components/shared/SoundFX";
import { Zap, Check, Edit3, X } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import {
  getPendingSmsTransactions,
  removePendingSmsTransaction,
  clearAllPendingSmsTransactions,
  type PendingSmsTransaction,
} from "@/lib/sms/sms-sync-service";
import { type Category } from "@/types";
import { useAddTransaction } from "@/lib/queries/money";
import { categorizeTransaction } from "@/lib/finance/categorize-transaction";
import { cleanMerchantDisplayName } from "@/lib/sms/merchant-display";

interface PendingSmsTransactionsBannerProps {
  categories: Category[];
  onOpenEditModal: (prefillData: {
    amount: number;
    merchant: string;
    date: string;
    paymentMethod: string;
    categoryId?: string;
    dedupSignature: string;
    pendingId: string;
  }) => void;
}

export function PendingSmsTransactionsBanner({
  categories,
  onOpenEditModal,
}: PendingSmsTransactionsBannerProps) {
  const [pendingList, setPendingList] = useState<PendingSmsTransaction[]>([]);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  const addTransactionMutation = useAddTransaction();

  const loadPending = useCallback(async () => {
    try {
      const items = await getPendingSmsTransactions();
      setPendingList(items || []);
    } catch (err) {
      console.warn("[PendingSmsBanner] Could not load pending transactions:", err);
    }
  }, []);

  useEffect(() => {
    loadPending();

    const handleFocus = () => {
      loadPending();
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadPending();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadPending();
      }
    }, 30000);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      clearInterval(timer);
    };
  }, [loadPending]);

  if (pendingList.length === 0) {
    return null;
  }

  const resolveFallbackCategory = () => {
    const expenseCats = categories.filter((c) => !c.archived && c.type === "expense");
    return (
      expenseCats.find((c) => /^(general|other|miscellaneous)$/i.test(c.name.trim())) ||
      expenseCats[0] || { id: "cat-general", name: "General" }
    );
  };

  const resolveMerchantMeta = (rawMerchant: string) => {
    const displayName = cleanMerchantDisplayName(rawMerchant);
    const matched =
      categorizeTransaction(displayName, categories, "expense") ||
      categorizeTransaction(rawMerchant, categories, "expense");
    if (matched) {
      return {
        displayName,
        categoryId: matched.categoryId,
        categoryName: matched.categoryName,
        source: matched.source,
      };
    }
    const fallback = resolveFallbackCategory();
    return {
      displayName,
      categoryId: fallback.id,
      categoryName: fallback.name,
      source: "fallback" as const,
    };
  };

  const handleQuickRegister = async (item: PendingSmsTransaction) => {
    setIsProcessing(item.id);
    soundFX.play("pop");

    try {
      const { displayName, categoryId, categoryName } = resolveMerchantMeta(item.merchant);

      await addTransactionMutation.mutateAsync({
        amount: item.amount,
        type: "expense",
        categoryId,
        date: item.date || new Date().toISOString().split("T")[0],
        note: displayName,
        paymentMethod: "UPI",
        source: "bank_sms",
        dedupSignature: item.dedupSignature,
        sourceMetadata: {
          bankName: item.bankName,
          accountMasked: item.accountLast4,
          rawSender: item.rawSender || item.bankName,
        },
      });

      await removePendingSmsTransaction(item.dedupSignature, item.id);
      setPendingList((prev) =>
        prev.filter((p) => p.id !== item.id && p.dedupSignature !== item.dedupSignature)
      );

      soundFX.play("celebrate");
      strobiToast.money(
        `Logged ₹${item.amount.toLocaleString()} · ${categoryName}`,
        {
          description: `${displayName} (${item.bankName})`,
          expression: "celebrate",
        }
      );
    } catch (err: unknown) {
      soundFX.play("error");
      const msg = err instanceof Error ? err.message : "Failed to register transaction";
      strobiToast.error(msg);
    } finally {
      setIsProcessing(null);
    }
  };

  const handleEditAndRegister = (item: PendingSmsTransaction) => {
    soundFX.play("click");
    const { displayName, categoryId } = resolveMerchantMeta(item.merchant);
    onOpenEditModal({
      amount: item.amount,
      merchant: displayName,
      date: item.date,
      paymentMethod: "UPI",
      categoryId,
      dedupSignature: item.dedupSignature,
      pendingId: item.id,
    });
  };

  const handleDismiss = async (item: PendingSmsTransaction) => {
    soundFX.play("pop");
    const displayName = cleanMerchantDisplayName(item.merchant);
    let undone = false;

    setPendingList((prev) =>
      prev.filter((p) => p.id !== item.id && p.dedupSignature !== item.dedupSignature)
    );

    const commitTimer = setTimeout(() => {
      if (!undone) {
        void removePendingSmsTransaction(item.dedupSignature, item.id);
      }
    }, 5200);

    strobiToast.money("Alert dismissed", {
      description: `₹${item.amount.toLocaleString()} · ${displayName}`,
      action: {
        label: "Undo",
        onClick: () => {
          undone = true;
          clearTimeout(commitTimer);
          setPendingList((prev) => {
            if (prev.some((p) => p.id === item.id || p.dedupSignature === item.dedupSignature)) {
              return prev;
            }
            return [item, ...prev];
          });
          soundFX.play("pop");
        },
      },
    });
  };

  const handleClearAll = async () => {
    soundFX.play("pop");
    await clearAllPendingSmsTransactions();
    setPendingList([]);
    strobiToast.money("All pending payment alerts cleared");
  };

  return (
    <div className="mb-4 space-y-2.5 animate-in fade-in slide-in-from-top-3 duration-200">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-[var(--pastel-mint)]" />
          <h3 className="text-[11.5px] font-mono font-semibold uppercase tracking-wider text-ink dark:text-[#F4EFE6]">
            Bank alerts ({pendingList.length})
          </h3>
        </div>
        {pendingList.length > 1 && (
          <button
            type="button"
            onClick={handleClearAll}
            className="text-[11.5px] font-mono text-[#57524C] dark:text-[#B3ACA2] hover:text-[#B45353] dark:hover:text-[#F2A79A] transition-colors cursor-pointer"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {pendingList.map((item) => {
          const { displayName, categoryName: suggestedCategory, source } = resolveMerchantMeta(item.merchant);

          return (
            <div
              key={item.id}
              className="bg-surface dark:bg-[#1B1A18] rounded-[22px] p-4 shadow-[0_2px_10px_rgba(27,25,23,0.06)] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--pastel-mint)]/30 text-ink dark:text-[#F4EFE6]">
                  <Zap className="size-3 text-[#2F855A] dark:text-[#8AD4A0]" />
                  <span className="text-[10.5px] font-mono font-semibold">
                    {item.bankName}
                    {item.accountLast4 ? ` · XX${item.accountLast4}` : ""}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleDismiss(item)}
                  aria-label="Dismiss alert"
                  className="size-7 rounded-full bg-[#FAF7F2] dark:bg-[#262422] text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              </div>

              <div className="flex items-baseline justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[15.5px] font-semibold text-ink dark:text-[#F4EFE6] leading-snug break-words line-clamp-2">
                    {displayName}
                  </div>
                  <div className="text-[12px] text-[#57524C] dark:text-[#B3ACA2] mt-0.5 font-mono">
                    {suggestedCategory}
                    {source === "learned" ? " · Learned" : ""}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="text-[26px] font-heading text-ink dark:text-[#F4EFE6] tabular-nums leading-none">
                    ₹
                    {item.amount.toLocaleString(undefined, {
                      minimumFractionDigits: item.amount % 1 === 0 ? 0 : 2,
                    })}
                  </div>
                  <div className="text-[10px] font-mono text-[#57524C] dark:text-[#B3ACA2] uppercase tracking-wider mt-0.5">
                    Outflow
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2.5 border-t border-[#F0ECE6] dark:border-white/10">
                <button
                  type="button"
                  disabled={isProcessing === item.id}
                  onClick={() => handleQuickRegister(item)}
                  className="flex-1 h-10 px-4 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] active:scale-[0.98] transition-transform flex items-center justify-center gap-1.5 cursor-pointer font-semibold text-[13px] disabled:opacity-50"
                >
                  <Check className="size-3.5 stroke-[2.5]" />
                  <span>
                    {isProcessing === item.id ? "Registering..." : "1-Tap Register"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEditAndRegister(item)}
                  className="h-10 px-4 rounded-full bg-[#FAF7F2] dark:bg-[#262422] text-ink dark:text-[#F4EFE6] active:scale-[0.98] transition-transform flex items-center justify-center gap-1.5 cursor-pointer font-semibold text-[13px]"
                >
                  <Edit3 className="size-3.5" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { type Transaction, type Category } from "@/types";
import { format, parseISO } from "date-fns";
import {
  Share2,
  Copy,
  Edit2,
  Trash2,
  Check,
  Users,
  MessageCircle,
  Plus,
  Minus,
} from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { strobiToast, toast } from "@/lib/utils/toasts";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "@/components/money/MoneyQuickActionsAndCards";
import { splitBill } from "@/lib/finance/money-math";

interface ThermalReceiptSlipProps {
  transaction: Transaction;
  category?: Category | null;
  currencySymbol: string;
  onEdit: (tx: Transaction) => void;
  onDuplicate: (tx: Transaction) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose?: () => void;
}

/**
 * Formats a clean WhatsApp / SMS message for splitting expenses with roommates/friends.
 */
export function formatReceiptShareText(
  transaction: Transaction,
  categoryName: string,
  categoryIcon: string,
  currencySymbol: string,
  splitCount: number = 1
): string {
  let formattedDate = transaction.date;
  try {
    const d = parseISO(transaction.date);
    formattedDate = format(d, "dd-MMM-yyyy").toUpperCase();
  } catch {}

  const totalAmount = Number(transaction.amount);
  const splits = splitCount > 1 ? splitBill(totalAmount, splitCount) : [totalAmount];
  const perPerson = splits[0] || totalAmount;

  let text = `🧾 *INVICTUS ${splitCount > 1 ? "SPLIT BILL" : "EXPENSE"} RECEIPT*
━━━━━━━━━━━━━━━━━━━━
📍 *Category:* ${categoryName} ${categoryIcon}
📅 *Date:* ${formattedDate}
💳 *Paid Via:* ${transaction.paymentMethod === "cash" ? "Cash" : transaction.paymentMethod?.toUpperCase() || "UPI"}
💰 *Total Amount:* ${currencySymbol}${totalAmount.toLocaleString()}`;

  if (splitCount > 1) {
    text += `\n👥 *Split:* ${splitCount} ways (${currencySymbol}${perPerson.toLocaleString()} / person)`;
  }

  if (transaction.note) {
    text += `\n📝 *Note:* "${transaction.note}"`;
  }

  text += `\n━━━━━━━━━━━━━━━━━━━━`;

  if (splitCount > 1) {
    text += `\n💸 *Please send your share (${currencySymbol}${perPerson.toLocaleString()}):*\n👉 Pay via UPI / Cash to settle up`;
  }

  text += `\n_Shared via Invictus Life OS_`;
  return text;
}

const BARCODE_BARS = [
  3, 1, 2, 4, 1, 2, 1, 3, 2, 4, 1, 3, 1, 2, 4, 2, 1, 3, 1, 2, 3, 1, 4, 2, 1, 3, 2, 1, 4, 1, 3, 2, 1, 3, 2,
];

export function ThermalReceiptSlip({
  transaction,
  category,
  currencySymbol,
  onEdit,
  onDuplicate,
  onDelete,
  onClose,
}: ThermalReceiptSlipProps) {
  const [splitCount, setSplitCount] = useState<number>(1);
  const [copiedShare, setCopiedShare] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isIncome = transaction.type === "income";

  React.useEffect(() => {
    soundFX.playPop();
  }, []);

  let formattedDate = transaction.date;
  let formattedTime = "12:00 PM";
  try {
    const d = parseISO(transaction.date);
    formattedDate = format(d, "dd MMM yyyy");
    formattedTime = format(new Date(), "h:mm a");
  } catch {}

  const totalAmount = Number(transaction.amount);
  const splits = splitCount > 1 ? splitBill(totalAmount, splitCount) : [totalAmount];
  const perPersonShare = splits[0] || totalAmount;

  const categoryName = category?.name || "General Expense";
  const billBreakdown = formatReceiptShareText(
    transaction,
    categoryName,
    "",
    currencySymbol,
    splitCount
  );

  const handleNativeShare = async () => {
    soundFX.playCashRegister();
    soundFX.vibrate([20, 40]);

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Invictus Receipt: ${categoryName}`,
          text: billBreakdown,
        });
        strobiToast.money("Receipt shared");
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(billBreakdown);
        setCopiedShare(true);
        strobiToast.money("Receipt copied", {
          description:
            splitCount > 1
              ? `Split ${splitCount} ways (${currencySymbol}${perPersonShare}/each)`
              : "Ready to paste in WhatsApp or chat",
        });
        setTimeout(() => setCopiedShare(false), 2600);
      }
    } catch {
      toast.error("Could not copy receipt");
    }
  };

  const handleWhatsAppDirect = () => {
    soundFX.playCashRegister();
    soundFX.vibrate(20);
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(billBreakdown)}`;
    if (typeof window !== "undefined") {
      window.open(url, "_blank");
    }
  };

  const handleDuplicate = async () => {
    setIsDuplicating(true);
    try {
      soundFX.playPop();
      soundFX.vibrate(20);
      await onDuplicate(transaction);
      onClose?.();
    } finally {
      setIsDuplicating(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      soundFX.playPop();
      await onDelete(transaction.id);
      onClose?.();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Subtle Paper Receipt Card with Soft Sawtooth Edges */}
      <div className="relative mx-auto max-w-sm drop-shadow-[0_14px_30px_rgba(27,25,23,0.1)] select-text">
        {/* Top Perforated Edge */}
        <svg
          className="w-full h-3 text-[#FFFDF8] fill-current block"
          viewBox="0 0 300 12"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,12 L6,2 L12,12 L18,2 L24,12 L30,2 L36,12 L42,2 L48,12 L54,2 L60,12 L66,2 L72,12 L78,2 L84,12 L90,2 L96,12 L102,2 L108,12 L114,2 L120,12 L126,2 L132,12 L138,2 L144,12 L150,2 L156,12 L162,2 L168,12 L174,2 L180,12 L186,2 L192,12 L198,2 L204,12 L210,2 L216,12 L222,2 L228,12 L234,2 L240,12 L246,2 L252,12 L258,2 L264,12 L270,2 L276,12 L282,2 L288,12 L294,2 L300,12 Z" />
        </svg>

        {/* Paper Body */}
        <div className="bg-[#FFFDF8] text-[#1B1917] px-5 sm:px-6 py-5 space-y-4">
          {/* Header */}
          <div className="text-center space-y-1 border-b border-dashed border-[#1B1917]/15 pb-3.5">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#1B1917] text-[#FAF7F2] font-mono text-[10px] tracking-[0.12em] uppercase font-semibold">
              Invictus Ledger
            </span>
            <p className="font-mono text-[11px] text-[#6F6A62] pt-1">
              {formattedDate} · {formattedTime}
            </p>
          </div>

          {/* Category & Payment Mode Pills */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF7F2] text-[#1B1917] text-[12px] font-semibold">
              <CategoryIcon name={category?.icon} className="size-3.5 text-[#1B1917]" />
              <span className="truncate max-w-[140px]">{categoryName}</span>
            </span>

            <span
              className={cn(
                "px-2.5 py-1 rounded-full font-mono text-[11px] font-semibold uppercase",
                transaction.paymentMethod === "cash"
                  ? "bg-[var(--pastel-mint)] text-[#1B1917]"
                  : "bg-[var(--pastel-sky)] text-[#1B1917]"
              )}
            >
              {transaction.paymentMethod === "cash"
                ? "Cash"
                : transaction.paymentMethod?.toUpperCase() || "UPI"}
            </span>
          </div>

          {/* Note */}
          {transaction.note && (
            <p className="rounded-[14px] bg-[#FAF7F2] px-3.5 py-2.5 text-[13px] text-[#1B1917]/85 italic text-center">
              &ldquo;{transaction.note}&rdquo;
            </p>
          )}

          {/* Hero Total */}
          <div className="border-y border-dashed border-[#1B1917]/15 py-4 text-center space-y-1">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6F6A62]">
              {isIncome ? "Amount received" : "Total paid"}
            </p>
            <p
              className={cn(
                "font-heading text-[42px] leading-none tabular-nums",
                isIncome ? "text-[#167A45]" : "text-[#1B1917]"
              )}
            >
              {isIncome ? "+" : "-"}
              {currencySymbol}
              {totalAmount.toLocaleString(undefined, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              })}
            </p>
          </div>

          {/* Split Bill Card (expenses only) */}
          {!isIncome && (
            <div className="rounded-[18px] bg-[#FAF7F2] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B1917]">
                  <Users className="size-3.5" />
                  <span>Split bill</span>
                </span>
                <span className="font-mono text-[11.5px] text-[#6F6A62]">
                  {splitCount === 1 ? "Solo" : `${splitCount} people`}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 shadow-[0_1px_4px_rgba(27,25,23,0.06)]">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      setSplitCount((prev) => Math.max(1, prev - 1));
                    }}
                    disabled={splitCount <= 1}
                    className="size-6 rounded-full flex items-center justify-center hover:bg-[#EFECE6] disabled:opacity-30 cursor-pointer"
                    aria-label="Decrease split count"
                  >
                    <Minus className="size-3" />
                  </button>
                  <span className="font-mono font-semibold text-[13px] min-w-6 text-center tabular-nums">
                    {splitCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      setSplitCount((prev) => Math.min(10, prev + 1));
                    }}
                    disabled={splitCount >= 10}
                    className="size-6 rounded-full flex items-center justify-center hover:bg-[#EFECE6] disabled:opacity-30 cursor-pointer"
                    aria-label="Increase split count"
                  >
                    <Plus className="size-3" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {[2, 3, 4, 5].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => {
                        soundFX.playPop();
                        setSplitCount(count);
                      }}
                      className={cn(
                        "size-7 rounded-full font-mono text-[11.5px] font-semibold transition-colors cursor-pointer",
                        splitCount === count
                          ? "bg-[#1B1917] text-[#FAF7F2]"
                          : "bg-white text-[#1B1917] hover:bg-[#EFECE6]"
                      )}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>

              {splitCount > 1 && (
                <div className="pt-2 border-t border-dashed border-[#1B1917]/12 flex items-center justify-between">
                  <span className="text-[12px] text-[#6F6A62]">Per person</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--pastel-mint)] text-[#1B1917] font-mono text-[13px] font-semibold tabular-nums">
                    {currencySymbol}
                    {perPersonShare.toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Attached Photo */}
          {transaction.attachmentUrl && (
            <div className="rounded-[16px] bg-[#FAF7F2] p-2.5 space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#6F6A62] block">
                Attached photo
              </span>
              <img
                src={transaction.attachmentUrl}
                alt="Receipt proof"
                className="w-full max-h-40 object-contain rounded-[12px]"
              />
            </div>
          )}

          {/* Minimalist Barcode */}
          <div className="flex flex-col items-center justify-center pt-1">
            <div className="flex items-center justify-center h-9 gap-[2px] opacity-80">
              {BARCODE_BARS.map((w, idx) => (
                <div
                  key={idx}
                  className="h-full bg-[#1B1917] rounded-full"
                  style={{ width: `${w}px` }}
                />
              ))}
            </div>
            <span className="font-mono text-[9.5px] tracking-[0.18em] text-[#6F6A62] mt-1.5">
              INV-{transaction.id.slice(-8).toUpperCase()}
            </span>
          </div>
        </div>

        {/* Bottom Perforated Edge */}
        <svg
          className="w-full h-3 text-[#FFFDF8] fill-current block"
          viewBox="0 0 300 12"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,0 L6,10 L12,0 L18,10 L24,0 L30,10 L36,0 L42,10 L48,0 L54,10 L60,0 L66,10 L72,0 L78,10 L84,0 L90,10 L96,0 L102,10 L108,0 L114,10 L120,0 L126,10 L132,0 L138,10 L144,0 L150,10 L156,0 L162,10 L168,0 L174,10 L180,0 L186,10 L192,0 L198,10 L204,0 L210,10 L216,0 L222,10 L228,0 L234,10 L240,0 L246,10 L252,0 L258,10 L264,0 L270,10 L276,0 L282,10 L288,0 L294,10 L300,0 Z" />
        </svg>
      </div>

      {/* Clean Rounded-Full Action Dock */}
      <div className="max-w-sm mx-auto space-y-2.5 pt-1">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleNativeShare}
            className="h-11 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
          >
            {copiedShare ? (
              <>
                <Check className="size-4" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Share2 className="size-4" />
                <span>{splitCount > 1 ? `Share split (${splitCount})` : "Share slip"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleWhatsAppDirect}
            className="h-11 rounded-full bg-[var(--pastel-mint)] text-[#1B1917] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
          >
            <MessageCircle className="size-4" />
            <span>WhatsApp</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={isDuplicating}
            onClick={handleDuplicate}
            className="h-10 rounded-full bg-[#EFECE6] hover:bg-[#E7E2D9] text-[#1B1917] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            <Copy className="size-3.5" />
            <span>{isDuplicating ? "…" : "Copy"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose?.();
              onEdit(transaction);
            }}
            className="h-10 rounded-full bg-[#EFECE6] hover:bg-[#E7E2D9] text-[#1B1917] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <Edit2 className="size-3.5" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDelete}
            className="h-10 rounded-full bg-[#FDECEC] hover:bg-[#FADADA] text-[#B42318] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="size-3.5" />
            <span>{isDeleting ? "…" : "Delete"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

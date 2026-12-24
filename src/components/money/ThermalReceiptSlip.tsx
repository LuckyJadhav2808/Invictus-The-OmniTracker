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
  ExternalLink,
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
  try {
    formattedDate = format(parseISO(transaction.date), "EEE, dd MMM yyyy");
  } catch {}

  let formattedTime: string | null = null;
  if (transaction.createdAt) {
    try {
      const parsed = new Date(transaction.createdAt);
      if (!Number.isNaN(parsed.getTime())) {
        formattedTime = format(parsed, "h:mm a");
      }
    } catch {}
  }

  const totalAmount = Number(transaction.amount);
  const splits = splitCount > 1 ? splitBill(totalAmount, splitCount) : [totalAmount];
  const perPersonShare = splits[0] || totalAmount;

  const categoryName = category?.name || (isIncome ? "Income" : "General Expense");
  const paymentLabel =
    transaction.paymentMethod === "cash"
      ? "Cash"
      : transaction.paymentMethod?.toUpperCase() || "UPI";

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
      {/* Paper Receipt Card — inline light colors prevent dark-mode globals.css from mutating inner chips */}
      <div className="relative mx-auto max-w-sm drop-shadow-[0_12px_26px_rgba(27,25,23,0.12)] select-text">
        <svg
          className="w-full h-2.5 block"
          viewBox="0 0 300 10"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ color: "#FFFDF8", fill: "currentColor" }}
        >
          <path d="M0,10 L6,2 L12,10 L18,2 L24,10 L30,2 L36,10 L42,2 L48,10 L54,2 L60,10 L66,2 L72,10 L78,2 L84,10 L90,2 L96,10 L102,2 L108,10 L114,2 L120,10 L126,2 L132,10 L138,2 L144,10 L150,2 L156,10 L162,2 L168,10 L174,2 L180,10 L186,2 L192,10 L198,2 L204,10 L210,2 L216,10 L222,2 L228,10 L234,2 L240,10 L246,2 L252,10 L258,2 L264,10 L270,2 L276,10 L282,2 L288,10 L294,2 L300,10 Z" />
        </svg>

        <div
          className="px-5 py-4 space-y-3.5"
          style={{ backgroundColor: "#FFFDF8", color: "#1B1917" }}
        >
          {/* Meta Header */}
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold"
              style={{ backgroundColor: "#F2EEE8", color: "#1B1917" }}
            >
              <CategoryIcon name={category?.icon} className="size-3.5" />
              <span className="truncate max-w-[140px]">{categoryName}</span>
            </span>

            <span
              className="px-2.5 py-1 rounded-full font-mono text-[11px] font-semibold uppercase"
              style={{
                backgroundColor: transaction.paymentMethod === "cash" ? "#8FD1A2" : "#67C7E4",
                color: "#141210",
              }}
            >
              {paymentLabel}
            </span>
          </div>

          {/* Hero Total */}
          <div
            className="border-y border-dashed py-4 text-center space-y-1"
            style={{ borderColor: "rgba(27,25,23,0.14)" }}
          >
            <p
              className="font-mono text-[10.5px] uppercase tracking-[0.08em]"
              style={{ color: "#6F6A62" }}
            >
              {isIncome ? "Received" : "Paid"} · {formattedDate}
              {formattedTime ? ` · ${formattedTime}` : ""}
            </p>
            <p
              className="font-heading text-[42px] leading-none tabular-nums"
              style={{ color: isIncome ? "#167A45" : "#1B1917" }}
            >
              {isIncome ? "+" : "-"}
              {currencySymbol}
              {totalAmount.toLocaleString(undefined, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              })}
            </p>
            {transaction.note && (
              <p className="text-[13.5px] font-medium pt-1" style={{ color: "#4A4640" }}>
                &ldquo;{transaction.note}&rdquo;
              </p>
            )}
          </div>

          {/* Compact 1-Row Split Selector (expenses only) */}
          {!isIncome && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold"
                  style={{ color: "#1B1917" }}
                >
                  <Users className="size-3.5" />
                  Split
                </span>

                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((count) => {
                    const active = splitCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => {
                          soundFX.playPop();
                          setSplitCount(count);
                        }}
                        style={{
                          backgroundColor: active ? "#1B1917" : "#F2EEE8",
                          color: active ? "#FAF7F2" : "#1B1917",
                        }}
                        className={cn(
                          "h-7 min-w-7 px-2 rounded-full font-mono text-[11.5px] font-semibold transition-transform active:scale-95 cursor-pointer"
                        )}
                      >
                        {count === 1 ? "1" : count}
                      </button>
                    );
                  })}
                </div>
              </div>

              {splitCount > 1 && (
                <div
                  className="rounded-full px-3 py-1.5 flex items-center justify-between text-[12px]"
                  style={{ backgroundColor: "#F2EEE8", color: "#1B1917" }}
                >
                  <span style={{ color: "#6F6A62" }}>Each ({splitCount} ways)</span>
                  <span
                    className="font-mono font-semibold tabular-nums"
                    style={{ color: "#1B1917" }}
                  >
                    {currencySymbol}
                    {perPersonShare.toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Attached Photo */}
          {transaction.attachmentUrl && (
            <div className="space-y-1.5">
              <img
                src={transaction.attachmentUrl}
                alt="Receipt proof"
                className="w-full max-h-40 object-contain rounded-[12px]"
                style={{ backgroundColor: "#F7F4EF" }}
              />
              <a
                href={transaction.attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11.5px] font-semibold inline-flex items-center gap-1 underline underline-offset-2"
                style={{ color: "#1B1917" }}
              >
                Open full image
                <ExternalLink className="size-3" />
              </a>
            </div>
          )}

          {/* Compact Reference ID */}
          <p
            className="text-center font-mono text-[10px] tracking-[0.14em] uppercase pt-0.5"
            style={{ color: "#8E877E" }}
          >
            REF · INV-{transaction.id.slice(-8).toUpperCase()}
          </p>
        </div>

        <svg
          className="w-full h-2.5 block"
          viewBox="0 0 300 10"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ color: "#FFFDF8", fill: "currentColor" }}
        >
          <path d="M0,0 L6,8 L12,0 L18,8 L24,0 L30,8 L36,0 L42,8 L48,0 L54,8 L60,0 L66,8 L72,0 L78,8 L84,0 L90,8 L96,0 L102,8 L108,0 L114,8 L120,0 L126,8 L132,0 L138,8 L144,0 L150,8 L156,0 L162,8 L168,0 L174,8 L180,0 L186,8 L192,0 L198,8 L204,0 L210,8 L216,0 L222,8 L228,0 L234,8 L240,0 L246,8 L252,0 L258,8 L264,0 L270,8 L276,0 L282,8 L288,0 L294,8 L300,0 Z" />
        </svg>
      </div>

      {/* Action Dock: Primary (Share + Edit), Secondary (Copy + WhatsApp + Delete) */}
      <div className="max-w-sm mx-auto space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleNativeShare}
            className="h-11 rounded-full bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F7F4EE] dark:text-[#141210] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
          >
            {copiedShare ? (
              <>
                <Check className="size-4" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Share2 className="size-4" />
                <span>{splitCount > 1 ? `Share (${splitCount})` : "Share"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose?.();
              onEdit(transaction);
            }}
            className="h-11 rounded-full bg-[#EFECE6] dark:bg-[#262421] text-ink text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Edit2 className="size-3.5" />
            <span>Edit</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={isDuplicating}
            onClick={handleDuplicate}
            className="h-10 rounded-full bg-[#EFECE6] dark:bg-[#262421] text-ink text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            <Copy className="size-3.5" />
            <span>{isDuplicating ? "…" : "Duplicate"}</span>
          </button>

          <button
            type="button"
            onClick={handleWhatsAppDirect}
            className="h-10 rounded-full bg-[var(--pastel-mint)] text-[#141210] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <MessageCircle className="size-3.5" />
            <span>WhatsApp</span>
          </button>

          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDelete}
            className="h-10 rounded-full bg-[#FDECEC] dark:bg-[#3B1E1E] text-[#B42318] dark:text-[#F9A8A8] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="size-3.5" />
            <span>{isDeleting ? "…" : "Delete"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

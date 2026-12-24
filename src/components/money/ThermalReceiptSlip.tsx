"use client";

import React, { useState, useMemo, useEffect } from "react";
import { type Transaction, type Category } from "@/types";
import { format, parseISO } from "date-fns";
import {
  Share2,
  Copy,
  Trash2,
  Check,
  Users,
  MessageCircle,
  ExternalLink,
  ChevronDown,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { strobiToast, toast } from "@/lib/utils/toasts";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "@/components/money/MoneyQuickActionsAndCards";
import { splitBill } from "@/lib/finance/money-math";
import { useWhoOwesWhoStore } from "@/store/who-owes-who-store";
import { generateReceiptPngBlob } from "@/lib/money/receipt-image";
import { getReceiptPatch, parseReceiptAmount } from "@/lib/money/receipt-edit";
import { MerchantCategoryCache } from "@/lib/sms/merchant-cache";

export type ReceiptQuickUpdates = Partial<
  Pick<Transaction, "categoryId" | "paymentMethod" | "amount" | "type" | "date" | "note">
>;

interface ThermalReceiptSlipProps {
  transaction: Transaction;
  category?: Category | null;
  categories?: Category[];
  currencySymbol: string;
  onEdit?: (tx: Transaction) => void;
  onQuickUpdate?: (updates: ReceiptQuickUpdates) => Promise<void>;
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
  categories = [],
  currencySymbol,
  onQuickUpdate,
  onDuplicate,
  onDelete,
  onClose,
}: ThermalReceiptSlipProps) {
  const [splitCount, setSplitCount] = useState<number>(1);
  const [copiedShare, setCopiedShare] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Direct inline edit draft state (View = Edit)
  const [draftAmount, setDraftAmount] = useState<string>(String(transaction.amount ?? ""));
  const [draftType, setDraftType] = useState<"income" | "expense">(
    transaction.type === "income" ? "income" : "expense"
  );
  const [draftDate, setDraftDate] = useState<string>((transaction.date || "").slice(0, 10));
  const [draftNote, setDraftNote] = useState<string>(transaction.note || "");

  useEffect(() => {
    setDraftAmount(String(transaction.amount ?? ""));
    setDraftType(transaction.type === "income" ? "income" : "expense");
    setDraftDate((transaction.date || "").slice(0, 10));
    setDraftNote(transaction.note || "");
  }, [transaction.id, transaction.amount, transaction.type, transaction.date, transaction.note]);

  const ious = useWhoOwesWhoStore((s) => s.ious);
  const addIOU = useWhoOwesWhoStore((s) => s.addIOU);

  const alreadySplit = useMemo(
    () => ious.some((iou) => iou.linkedTransactionId === transaction.id),
    [ious, transaction.id]
  );

  const canInlineEdit = Boolean(onQuickUpdate);
  const isIncome = (canInlineEdit ? draftType : transaction.type) === "income";

  const parsedDraftAmount = parseReceiptAmount(draftAmount);
  const pendingPatch = useMemo(
    () =>
      canInlineEdit
        ? getReceiptPatch(
            {
              amount: Number(transaction.amount || 0),
              type: transaction.type === "income" ? "income" : "expense",
              date: (transaction.date || "").slice(0, 10),
              note: transaction.note || "",
            },
            {
              amountText: draftAmount,
              type: draftType,
              date: draftDate,
              note: draftNote,
            }
          )
        : null,
    [canInlineEdit, transaction.amount, transaction.type, transaction.date, transaction.note, draftAmount, draftType, draftDate, draftNote]
  );

  useEffect(() => {
    soundFX.playPop();
  }, []);

  const activeDateStr = canInlineEdit && draftDate ? draftDate : transaction.date;
  let formattedDate = activeDateStr;
  try {
    formattedDate = format(parseISO(activeDateStr), "EEE, dd MMM yyyy");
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

  const totalAmount =
    canInlineEdit && parsedDraftAmount !== null
      ? parsedDraftAmount
      : Number(transaction.amount);
  const splits = splitCount > 1 ? splitBill(totalAmount, splitCount) : [totalAmount];
  const perPersonShare = splits[0] || totalAmount;

  const categoryName = category?.name || (isIncome ? "Income" : "General Expense");
  const paymentLabel =
    transaction.paymentMethod === "cash"
      ? "Cash"
      : transaction.paymentMethod?.toUpperCase() || "UPI";

  const filteredCategories = useMemo(
    () => categories.filter((c) => !c.type || c.type === draftType),
    [categories, draftType]
  );

  const handleSaveInlineChanges = async () => {
    if (!onQuickUpdate || !pendingPatch || isUpdating) return;
    setIsUpdating(true);
    try {
      soundFX.playCompleteChime();
      await onQuickUpdate(pendingPatch);
      strobiToast.money("Changes saved");
    } catch {
      strobiToast.error("Couldn't save changes");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleResetInlineDraft = () => {
    soundFX.playPop();
    setDraftAmount(String(transaction.amount ?? ""));
    setDraftType(transaction.type === "income" ? "income" : "expense");
    setDraftDate((transaction.date || "").slice(0, 10));
    setDraftNote(transaction.note || "");
  };

  const billBreakdown = formatReceiptShareText(
    transaction,
    categoryName,
    "",
    currencySymbol,
    splitCount
  );

  const handleQuickPaymentToggle = async () => {
    if (!onQuickUpdate || isUpdating) return;
    const nextMethod = transaction.paymentMethod === "cash" ? "upi" : "cash";
    setIsUpdating(true);
    try {
      soundFX.playPop();
      await onQuickUpdate({ paymentMethod: nextMethod });
      strobiToast.money(`Marked as ${nextMethod.toUpperCase()}`);
    } catch {
      strobiToast.error("Couldn't update payment mode");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleQuickCategorySelect = async (categoryId: string, name: string) => {
    if (!onQuickUpdate || isUpdating || categoryId === transaction.categoryId) {
      setIsCategoryPickerOpen(false);
      return;
    }
    setIsUpdating(true);
    try {
      soundFX.playPop();
      await onQuickUpdate({ categoryId });
      // Teach the local merchant brain so future entries & SMS alerts auto-match
      const merchantHint = (draftNote || transaction.note || "").trim();
      if (merchantHint.length >= 3 && !/^(expense|income|general|upi payment)$/i.test(merchantHint)) {
        try {
          MerchantCategoryCache.set(merchantHint, categoryId, name, true);
        } catch {}
      }
      setIsCategoryPickerOpen(false);
      strobiToast.money(`Moved to ${name}`, {
        description: merchantHint.length >= 3 ? `Remembered for "${merchantHint}"` : undefined,
      });
    } catch {
      strobiToast.error("Couldn't update category");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAddSplitToLedger = () => {
    if (alreadySplit || splitCount <= 1 || isIncome) return;
    soundFX.playCompleteChime();
    const shares = splitBill(totalAmount, splitCount);
    const owedShares = shares.slice(1); // Index 0 is the payer's own share
    owedShares.forEach((amount, idx) => {
      addIOU({
        personName: `Friend ${idx + 1}`,
        amount,
        type: "lent",
        description: transaction.note || categoryName,
        linkedTransactionId: transaction.id,
      });
    });
    strobiToast.money(`Added ${owedShares.length} split ${owedShares.length === 1 ? "entry" : "entries"}`, {
      description: "Rename friends in Money → Splits anytime",
    });
  };

  const handleShareImageOrText = async () => {
    if (isSharing) return;
    setIsSharing(true);
    soundFX.playCashRegister();
    soundFX.vibrate([20, 40]);

    try {
      const isDark =
        typeof document !== "undefined" && document.documentElement.classList.contains("dark");
      const blob = await generateReceiptPngBlob({
        id: transaction.id,
        amount: totalAmount,
        type: isIncome ? "income" : "expense",
        dateLabel: formattedDate,
        timeLabel: formattedTime,
        categoryName,
        paymentLabel,
        currencySymbol,
        note: transaction.note,
        splitCount,
        isDark,
      });

      if (blob) {
        const fileName = `invictus-receipt-${transaction.id.slice(-6)}.png`;
        const file = new File([blob], fileName, { type: "image/png" });

        if (
          typeof navigator !== "undefined" &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [file] })
        ) {
          await navigator.share({
            files: [file],
            title: `Invictus Receipt: ${categoryName}`,
            text: billBreakdown,
          });
          strobiToast.money("Receipt PNG shared");
          return;
        }

        // Desktop fallback: download crisp PNG
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setCopiedShare(true);
        strobiToast.money("Receipt PNG saved", {
          description: "Ready to drop into WhatsApp or chat",
        });
        setTimeout(() => setCopiedShare(false), 2600);
        return;
      }

      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(billBreakdown);
        setCopiedShare(true);
        strobiToast.money("Receipt copied");
        setTimeout(() => setCopiedShare(false), 2600);
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      toast.error("Could not share receipt");
    } finally {
      setIsSharing(false);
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
      {/* Adaptive Paper Receipt Card (light #FFFDF8 / dark matte slate #22201D) */}
      <div className="relative mx-auto max-w-sm drop-shadow-[0_12px_26px_rgba(27,25,23,0.12)] dark:drop-shadow-[0_14px_30px_rgba(0,0,0,0.45)] select-text">
        <svg
          className="w-full h-2.5 block"
          viewBox="0 0 300 10"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ color: "var(--receipt-paper)", fill: "currentColor" }}
        >
          <path d="M0,10 L6,2 L12,10 L18,2 L24,10 L30,2 L36,10 L42,2 L48,10 L54,2 L60,10 L66,2 L72,10 L78,2 L84,10 L90,2 L96,10 L102,2 L108,10 L114,2 L120,10 L126,2 L132,10 L138,2 L144,10 L150,2 L156,10 L162,2 L168,10 L174,2 L180,10 L186,2 L192,10 L198,2 L204,10 L210,2 L216,10 L222,2 L228,10 L234,2 L240,10 L246,2 L252,10 L258,2 L264,10 L270,2 L276,10 L282,2 L288,10 L294,2 L300,10 Z" />
        </svg>

        <div
          className="px-5 py-4 space-y-3.5"
          style={{ backgroundColor: "var(--receipt-paper)", color: "var(--receipt-ink)" }}
        >
          {/* Meta Header: Tappable inline Category & Payment pills */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={!onQuickUpdate || filteredCategories.length === 0 || isUpdating}
              onClick={() => {
                if (!onQuickUpdate || filteredCategories.length === 0) return;
                soundFX.playPop();
                setIsCategoryPickerOpen((prev) => !prev);
              }}
              title={onQuickUpdate ? "Tap to change category" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold transition-transform",
                onQuickUpdate && filteredCategories.length > 0 && "cursor-pointer active:scale-95"
              )}
              style={{ backgroundColor: "var(--receipt-chip)", color: "var(--receipt-ink)" }}
            >
              <CategoryIcon name={category?.icon} className="size-3.5" />
              <span className="truncate max-w-[130px]">{categoryName}</span>
              {onQuickUpdate && filteredCategories.length > 0 && (
                <ChevronDown
                  className={cn(
                    "size-3 opacity-60 transition-transform",
                    isCategoryPickerOpen && "rotate-180"
                  )}
                />
              )}
            </button>

            <button
              type="button"
              disabled={!onQuickUpdate || isUpdating}
              onClick={handleQuickPaymentToggle}
              title={onQuickUpdate ? "Tap to switch UPI / Cash" : undefined}
              className={cn(
                "px-2.5 py-1 rounded-full font-mono text-[11px] font-semibold uppercase transition-transform",
                onQuickUpdate && "cursor-pointer active:scale-95"
              )}
              style={{
                backgroundColor: transaction.paymentMethod === "cash" ? "#8FD1A2" : "#67C7E4",
                color: "#141210",
              }}
            >
              {paymentLabel}
            </button>
          </div>

          {/* Inline Category Picker Tray */}
          {isCategoryPickerOpen && filteredCategories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {filteredCategories.map((cat) => {
                const active = cat.id === transaction.categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    disabled={isUpdating}
                    onClick={() => handleQuickCategorySelect(cat.id, cat.name)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer active:scale-95 transition-transform"
                    style={{
                      backgroundColor: active ? "var(--receipt-ink)" : "var(--receipt-chip)",
                      color: active ? "var(--receipt-paper)" : "var(--receipt-ink)",
                    }}
                  >
                    <CategoryIcon name={cat.icon} className="size-3" />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Hero Total — Direct Inline Editing (Amount, Type, Date, Note) */}
          <div
            className="border-y border-dashed py-4 text-center space-y-1.5"
            style={{ borderColor: "var(--receipt-border)" }}
          >
            <div
              className="flex items-center justify-center gap-1.5 flex-wrap font-mono text-[10.5px] uppercase tracking-[0.08em]"
              style={{ color: "var(--receipt-muted)" }}
            >
              {canInlineEdit ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      setDraftType((prev) => (prev === "income" ? "expense" : "income"));
                    }}
                    title="Tap to switch Income / Expense"
                    className="px-2 py-0.5 rounded-full font-semibold cursor-pointer active:scale-95 transition-transform"
                    style={{
                      backgroundColor: isIncome ? "rgba(78,159,105,0.16)" : "var(--receipt-chip)",
                      color: isIncome ? "#4E9F69" : "var(--receipt-ink)",
                    }}
                  >
                    {isIncome ? "Received" : "Paid"}
                  </button>
                  <span>·</span>
                  <label className="relative inline-flex items-center cursor-pointer hover:underline underline-offset-2">
                    <span>{formattedDate}</span>
                    <input
                      type="date"
                      aria-label="Transaction date"
                      value={draftDate}
                      onChange={(e) => setDraftDate(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                  </label>
                </>
              ) : (
                <span>
                  {isIncome ? "Received" : "Paid"} · {formattedDate}
                </span>
              )}
              {formattedTime ? <span>· {formattedTime}</span> : null}
            </div>

            {canInlineEdit ? (
              <div className="flex items-center justify-center gap-0.5">
                <span
                  className="font-heading text-[36px] leading-none"
                  style={{ color: isIncome ? "#4E9F69" : "var(--receipt-ink)" }}
                >
                  {isIncome ? "+" : "-"}
                  {currencySymbol}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="Transaction amount"
                  value={draftAmount}
                  onChange={(e) => setDraftAmount(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && pendingPatch) {
                      e.preventDefault();
                      handleSaveInlineChanges();
                    }
                  }}
                  style={{
                    color: isIncome ? "#4E9F69" : "var(--receipt-ink)",
                    width: `${Math.max(2, draftAmount.length + 0.5)}ch`,
                  }}
                  className="font-heading text-[42px] leading-none tabular-nums bg-transparent text-center outline-none max-w-[190px] border-b border-transparent focus:border-dashed focus:border-current"
                />
              </div>
            ) : (
              <p
                className="font-heading text-[42px] leading-none tabular-nums"
                style={{
                  color: isIncome ? "#4E9F69" : "var(--receipt-ink)",
                }}
              >
                {isIncome ? "+" : "-"}
                {currencySymbol}
                {totalAmount.toLocaleString(undefined, {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 2,
                })}
              </p>
            )}

            {canInlineEdit && parsedDraftAmount === null && (
              <p className="text-[11px] font-medium" style={{ color: "#B42318" }}>
                Enter a valid amount
              </p>
            )}

            {canInlineEdit ? (
              <input
                type="text"
                aria-label="Transaction note"
                value={draftNote}
                placeholder="Add a note…"
                onChange={(e) => setDraftNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && pendingPatch) {
                    e.preventDefault();
                    handleSaveInlineChanges();
                  }
                }}
                style={{ color: "var(--receipt-muted)" }}
                className="w-full bg-transparent text-center text-[13.5px] font-medium pt-0.5 outline-none placeholder:opacity-55 border-b border-transparent focus:border-dashed focus:border-current"
              />
            ) : (
              transaction.note && (
                <p
                  className="text-[13.5px] font-medium pt-1"
                  style={{ color: "var(--receipt-muted)" }}
                >
                  &ldquo;{transaction.note}&rdquo;
                </p>
              )
            )}
          </div>

          {/* Compact 1-Row Split Selector (expenses only) */}
          {!isIncome && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold"
                  style={{ color: "var(--receipt-ink)" }}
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
                          backgroundColor: active ? "var(--receipt-ink)" : "var(--receipt-chip)",
                          color: active ? "var(--receipt-paper)" : "var(--receipt-ink)",
                        }}
                        className="h-7 min-w-7 px-2 rounded-full font-mono text-[11.5px] font-semibold transition-transform active:scale-95 cursor-pointer"
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>

              {splitCount > 1 && (
                <div className="space-y-2">
                  <div
                    className="rounded-full px-3 py-1.5 flex items-center justify-between text-[12px]"
                    style={{ backgroundColor: "var(--receipt-chip)", color: "var(--receipt-ink)" }}
                  >
                    <span style={{ color: "var(--receipt-muted)" }}>
                      Each ({splitCount} ways)
                    </span>
                    <span
                      className="font-mono font-semibold tabular-nums"
                      style={{ color: "var(--receipt-ink)" }}
                    >
                      {currencySymbol}
                      {perPersonShare.toLocaleString()}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={alreadySplit}
                    onClick={handleAddSplitToLedger}
                    className="w-full h-9 rounded-full text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-transform disabled:opacity-65 disabled:cursor-default"
                    style={{
                      backgroundColor: alreadySplit ? "#8FD1A2" : "var(--receipt-ink)",
                      color: alreadySplit ? "#141210" : "var(--receipt-paper)",
                    }}
                  >
                    {alreadySplit ? (
                      <>
                        <Check className="size-3.5" />
                        <span>Added to Splits</span>
                      </>
                    ) : (
                      <>
                        <span>Add {splitCount - 1} to Splits</span>
                        <ArrowRight className="size-3.5" />
                      </>
                    )}
                  </button>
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
                style={{ backgroundColor: "var(--receipt-chip)" }}
              />
              <a
                href={transaction.attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11.5px] font-semibold inline-flex items-center gap-1 underline underline-offset-2"
                style={{ color: "var(--receipt-ink)" }}
              >
                Open full image
                <ExternalLink className="size-3" />
              </a>
            </div>
          )}

          {/* Compact Reference ID */}
          <p
            className="text-center font-mono text-[10px] tracking-[0.14em] uppercase pt-0.5"
            style={{ color: "var(--receipt-muted)" }}
          >
            REF · INV-{transaction.id.slice(-8).toUpperCase()}
          </p>
        </div>

        <svg
          className="w-full h-2.5 block"
          viewBox="0 0 300 10"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ color: "var(--receipt-paper)", fill: "currentColor" }}
        >
          <path d="M0,0 L6,8 L12,0 L18,8 L24,0 L30,8 L36,0 L42,8 L48,0 L54,8 L60,0 L66,8 L72,0 L78,8 L84,0 L90,8 L96,0 L102,8 L108,0 L114,8 L120,0 L126,8 L132,0 L138,8 L144,0 L150,8 L156,0 L162,8 L168,0 L174,8 L180,0 L186,8 L192,0 L198,8 L204,0 L210,8 L216,0 L222,8 L228,0 L234,8 L240,0 L246,8 L252,0 L258,8 L264,0 L270,8 L276,0 L282,8 L288,0 L294,8 L300,0 Z" />
        </svg>
      </div>

      {/* Action Dock: Save bar when dirty, otherwise Share + WhatsApp + Duplicate + Delete */}
      <div className="max-w-sm mx-auto space-y-2">
        {pendingPatch ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isUpdating}
              onClick={handleSaveInlineChanges}
              className="flex-1 h-11 rounded-full bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F7F4EE] dark:text-[#141210] text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
            >
              <Check className="size-4 stroke-[2.6]" />
              <span>{isUpdating ? "Saving…" : "Save changes"}</span>
            </button>

            <button
              type="button"
              disabled={isUpdating}
              onClick={handleResetInlineDraft}
              aria-label="Discard changes"
              className="h-11 px-4 rounded-full bg-[#EFECE6] dark:bg-[#262421] text-ink text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isSharing}
              onClick={handleShareImageOrText}
              className="h-11 rounded-full bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F7F4EE] dark:text-[#141210] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
            >
              {copiedShare ? (
                <>
                  <Check className="size-4" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Share2 className="size-4" />
                  <span>{splitCount > 1 ? `Share PNG (${splitCount})` : "Share PNG"}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleWhatsAppDirect}
              className="h-11 rounded-full bg-[var(--pastel-mint)] text-[#141210] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
            >
              <MessageCircle className="size-4" />
              <span>WhatsApp</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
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

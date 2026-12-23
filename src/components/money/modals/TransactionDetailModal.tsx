"use client";

import { useState } from "react";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { type Transaction, type Category } from "@/types";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import {
  Copy,
  Edit2,
  Trash2,
  Calendar,
  CreditCard,
  Tag,
  ExternalLink,
  Receipt,
  FileText,
  Smartphone,
  Banknote,
} from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { CategoryIcon } from "@/components/money/MoneyQuickActionsAndCards";
import { ThermalReceiptSlip } from "@/components/money/ThermalReceiptSlip";

interface TransactionDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: Transaction | null;
  category?: Category | null;
  currencySymbol: string;
  onEdit: (tx: Transaction) => void;
  onDuplicate: (tx: Transaction) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function TransactionDetailModal({
  open,
  onOpenChange,
  transaction,
  category,
  currencySymbol,
  onEdit,
  onDuplicate,
  onDelete,
}: TransactionDetailModalProps) {
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [viewMode, setViewMode] = useState<"receipt" | "inspector">("receipt");

  if (!transaction) return null;

  const isIncome = transaction.type === "income";

  let formattedDate = transaction.date;
  try {
    formattedDate = format(parseISO(transaction.date), "EEEE, MMMM d, yyyy");
  } catch {}

  const handleDuplicate = async () => {
    setIsDuplicating(true);
    try {
      soundFX.playPop();
      soundFX.vibrate(20);
      await onDuplicate(transaction);
      onOpenChange(false);
    } finally {
      setIsDuplicating(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(transaction.id);
      onOpenChange(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEdit = () => {
    onOpenChange(false);
    onEdit(transaction);
  };

  return (
    <ResponsiveFormContainer
      open={open}
      onOpenChange={onOpenChange}
      title={viewMode === "receipt" ? "Receipt" : "Details"}
      description={
        viewMode === "receipt"
          ? "Shareable slip & split calculator"
          : "Full entry record & metadata"
      }
    >
      <div className="space-y-5 pt-1">
        {/* Clean Pill Segmented Control */}
        <div className="flex items-center gap-1 p-1 rounded-full bg-[#EFECE6] dark:bg-[#24211E] max-w-[260px] mx-auto">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setViewMode("receipt");
            }}
            className={cn(
              "flex-1 h-9 rounded-full text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer",
              viewMode === "receipt"
                ? "bg-[#1B1917] text-[#FAF7F2]"
                : "text-[#6F6A62] hover:text-[#1B1917]"
            )}
          >
            <Receipt className="size-3.5" />
            <span>Receipt</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setViewMode("inspector");
            }}
            className={cn(
              "flex-1 h-9 rounded-full text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer",
              viewMode === "inspector"
                ? "bg-[#1B1917] text-[#FAF7F2]"
                : "text-[#6F6A62] hover:text-[#1B1917]"
            )}
          >
            <FileText className="size-3.5" />
            <span>Details</span>
          </button>
        </div>

        {viewMode === "receipt" ? (
          <ThermalReceiptSlip
            transaction={transaction}
            category={category}
            currencySymbol={currencySymbol}
            onEdit={handleEdit}
            onDuplicate={onDuplicate}
            onDelete={onDelete}
            onClose={() => onOpenChange(false)}
          />
        ) : (
          <div className="space-y-4">
            {/* Hero Summary Card */}
            <div
              className={cn(
                "rounded-[24px] p-5 text-center space-y-2",
                isIncome ? "bg-[var(--pastel-mint)]" : "bg-[var(--pastel-coral)]"
              )}
            >
              <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-white/85 text-[#1B1917] text-[11.5px] font-semibold">
                {isIncome ? "Income" : "Expense"}
              </span>

              <p className="font-heading text-[44px] leading-none text-[#1B1917] tabular-nums">
                {isIncome ? "+" : "-"}
                {currencySymbol}
                {Number(transaction.amount).toLocaleString()}
              </p>

              {transaction.note && (
                <p className="text-[14px] font-medium text-[#1B1917]/80">
                  {transaction.note}
                </p>
              )}
            </div>

            {/* Clean Hairline Metadata List */}
            <div className="rounded-[22px] bg-[#FAF7F2] dark:bg-[#24211E] px-4 divide-y divide-[#EBE6DE] dark:divide-white/10 text-[13.5px]">
              <div className="flex items-center justify-between py-3.5">
                <span className="text-[#6F6A62] inline-flex items-center gap-2">
                  <Tag className="size-4" />
                  Category
                </span>
                <span className="font-semibold text-[#1B1917] dark:text-[#FAF7F2] inline-flex items-center gap-1.5">
                  <CategoryIcon name={category?.icon} className="size-3.5" />
                  {category?.name || "General"}
                </span>
              </div>

              <div className="flex items-center justify-between py-3.5">
                <span className="text-[#6F6A62] inline-flex items-center gap-2">
                  <Calendar className="size-4" />
                  Date
                </span>
                <span className="font-semibold text-[#1B1917] dark:text-[#FAF7F2]">
                  {formattedDate}
                </span>
              </div>

              <div className="flex items-center justify-between py-3.5">
                <span className="text-[#6F6A62] inline-flex items-center gap-2">
                  <CreditCard className="size-4" />
                  Payment
                </span>
                <span className="font-semibold uppercase text-[#1B1917] dark:text-[#FAF7F2] inline-flex items-center gap-1.5 font-mono text-[12px]">
                  {transaction.paymentMethod === "cash" ? (
                    <>
                      <Banknote className="size-3.5" />
                      Cash
                    </>
                  ) : (
                    <>
                      <Smartphone className="size-3.5" />
                      {transaction.paymentMethod || "UPI"}
                    </>
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between py-3 text-[11.5px] font-mono text-[#6F6A62]">
                <span>Reference</span>
                <span>{transaction.id.slice(0, 14)}</span>
              </div>
            </div>

            {transaction.attachmentUrl && (
              <div className="rounded-[20px] bg-[#FAF7F2] p-3 space-y-2">
                <span className="text-[12px] font-semibold text-[#6F6A62] block">
                  Attached receipt
                </span>
                <img
                  src={transaction.attachmentUrl}
                  alt="Receipt"
                  className="w-full max-h-48 object-contain rounded-[14px] bg-white"
                />
                <a
                  href={transaction.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] font-semibold text-[#1B1917] inline-flex items-center gap-1 underline underline-offset-2"
                >
                  Open full image
                  <ExternalLink className="size-3" />
                </a>
              </div>
            )}

            {/* Action Pills */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                disabled={isDuplicating}
                onClick={handleDuplicate}
                className="h-11 rounded-full bg-[var(--pastel-gold)] text-[#1B1917] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                <Copy className="size-3.5" />
                <span>{isDuplicating ? "…" : "Copy"}</span>
              </button>

              <button
                type="button"
                onClick={handleEdit}
                className="h-11 rounded-full bg-[#EFECE6] text-[#1B1917] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <Edit2 className="size-3.5" />
                <span>Edit</span>
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="h-11 rounded-full bg-[#FDECEC] text-[#B42318] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                <span>{isDeleting ? "…" : "Delete"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </ResponsiveFormContainer>
  );
}

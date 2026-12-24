"use client";

import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { type Transaction, type Category } from "@/types";
import { ThermalReceiptSlip } from "@/components/money/ThermalReceiptSlip";

interface TransactionDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: Transaction | null;
  category?: Category | null;
  categories?: Category[];
  currencySymbol: string;
  onEdit: (tx: Transaction) => void;
  onQuickUpdate?: (updates: Partial<Pick<Transaction, "categoryId" | "paymentMethod">>) => Promise<void>;
  onDuplicate: (tx: Transaction) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function TransactionDetailModal({
  open,
  onOpenChange,
  transaction,
  category,
  categories,
  currencySymbol,
  onEdit,
  onQuickUpdate,
  onDuplicate,
  onDelete,
}: TransactionDetailModalProps) {
  if (!transaction) return null;

  return (
    <ResponsiveFormContainer
      open={open}
      onOpenChange={onOpenChange}
      title={transaction.type === "income" ? "Income" : "Expense"}
      description="Receipt & quick actions"
    >
      <div className="pt-1">
        <ThermalReceiptSlip
          transaction={transaction}
          category={category}
          categories={categories}
          currencySymbol={currencySymbol}
          onEdit={(tx) => {
            onOpenChange(false);
            onEdit(tx);
          }}
          onQuickUpdate={onQuickUpdate}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onClose={() => onOpenChange(false)}
        />
      </div>
    </ResponsiveFormContainer>
  );
}

"use client";

import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { type Transaction, type Category } from "@/types";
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
          currencySymbol={currencySymbol}
          onEdit={(tx) => {
            onOpenChange(false);
            onEdit(tx);
          }}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onClose={() => onOpenChange(false)}
        />
      </div>
    </ResponsiveFormContainer>
  );
}

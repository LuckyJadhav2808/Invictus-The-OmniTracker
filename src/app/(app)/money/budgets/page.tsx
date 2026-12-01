"use client";

import { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { Target, Plus } from "lucide-react";
import { SubpageLayout } from "@/components/shared/SubpageLayout";
import {
  useCategories,
  useTransactions,
  useBudgetPreferences,
  useAddCategory,
  useUpdateCategory,
  useDeleteCategory,
  useAddTransaction,
} from "@/lib/queries/money";
import { BudgetTabView } from "@/components/money/views/BudgetTabView";
import { computeMonthlyBudgetStats } from "@/lib/utils/budget-rollover";
import { soundFX } from "@/components/shared/SoundFX";
import { toast } from "sonner";
import type { Category } from "@/types";

const TransactionFormModal = dynamic(
  () => import("@/components/money/modals/TransactionFormModal").then((m) => m.TransactionFormModal),
  { ssr: false }
);
const CategoryFormModal = dynamic(
  () => import("@/components/money/modals/CategoryFormModal").then((m) => m.CategoryFormModal),
  { ssr: false }
);

export default function MoneyBudgetsPage() {
  const { data: categories = [] } = useCategories();
  const { data: transactions = [] } = useTransactions();
  const { data: budgetPrefs } = useBudgetPreferences();
  const addCatMutation = useAddCategory();
  const updateCatMutation = useUpdateCategory();
  const deleteCatMutation = useDeleteCategory();
  const addTxMutation = useAddTransaction();

  const [isTxOpen, setIsTxOpen] = useState(false);
  const [isCatOpen, setIsCatOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const upiBudget = budgetPrefs?.upiBudget ?? 10000;
  const cashBudget = budgetPrefs?.cashBudget ?? 5000;
  const enableRollover = budgetPrefs?.enableRollover ?? true;
  const currencySymbol = "₹";
  const baseBudget = upiBudget + cashBudget;

  const monthlyStats = useMemo(() => {
    return computeMonthlyBudgetStats({
      transactions,
      categories,
      baseBudget,
      enableRollover,
    });
  }, [transactions, categories, baseBudget, enableRollover]);

  return (
    <SubpageLayout
      appBarTitle="Budgets"
      backHref="/money"
      backLabel="Money"
      title="Budget Limits & Allowances"
      badge="Zero-Based Limits"
      badgeColorClass="bg-emerald-400/20 text-emerald-700 dark:text-[#03D26F] border-emerald-500/30"
      subtitle="Monthly allowances, daily safe pace & rollover discipline"
      icon={Target}
      rightAction={
        <button
          type="button"
          onClick={() => {
            soundFX.playPop();
            soundFX.vibrate(15);
            setIsTxOpen(true);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#161514] bg-[#CEF431] text-[#161514] font-heading font-black text-xs shadow-[2px_2px_0px_0px_#161514] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431] focus-visible:ring-offset-2"
        >
          <Plus className="size-3.5 stroke-[3]" />
          <span>Log Expense</span>
        </button>
      }
    >
      <BudgetTabView
        categories={categories}
        transactions={transactions}
        monthlyStats={monthlyStats}
        currencySymbol={currencySymbol}
        defaultUpiBudget={upiBudget}
        defaultCashBudget={cashBudget}
        defaultEnableRollover={enableRollover}
        onAddCategory={() => {
          setEditingCategory(null);
          setIsCatOpen(true);
        }}
        onEditCategory={(cat) => {
          setEditingCategory(cat);
          setIsCatOpen(true);
        }}
      />

      {isTxOpen && (
        <TransactionFormModal
          open={isTxOpen}
          onOpenChange={setIsTxOpen}
          categories={categories}
          transactions={transactions}
          currencySymbol={currencySymbol}
          onSave={async (payload) => {
            await addTxMutation.mutateAsync(payload as any);
            toast.success("Transaction logged!");
          }}
        />
      )}

      {isCatOpen && (
        <CategoryFormModal
          open={isCatOpen}
          onOpenChange={setIsCatOpen}
          initialData={editingCategory}
          currencySymbol={currencySymbol}
          onSave={async (payload) => {
            if (payload.id) {
              await updateCatMutation.mutateAsync(payload as any);
              toast.success("Category updated!");
            } else {
              await addCatMutation.mutateAsync(payload as any);
              toast.success("Category created!");
            }
          }}
          onDelete={async (id) => {
            await deleteCatMutation.mutateAsync(id);
            toast.success("Category deleted");
          }}
        />
      )}
    </SubpageLayout>
  );
}

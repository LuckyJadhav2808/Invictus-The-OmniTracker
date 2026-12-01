"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { BarChart2, FileDown } from "lucide-react";
import { SubpageLayout } from "@/components/shared/SubpageLayout";
import { useCategories, useTransactions, useAddTransaction } from "@/lib/queries/money";
import { AnalyticsTabView } from "@/components/money/views/AnalyticsTabView";
import { format } from "date-fns";
import { soundFX } from "@/components/shared/SoundFX";
import { toast } from "sonner";

const PDFExportModal = dynamic(
  () => import("@/components/money/PDFExportModal").then((m) => m.PDFExportModal),
  { ssr: false }
);
const TransactionFormModal = dynamic(
  () => import("@/components/money/modals/TransactionFormModal").then((m) => m.TransactionFormModal),
  { ssr: false }
);

export default function MoneyAnalyticsPage() {
  const { data: categories = [] } = useCategories();
  const { data: transactions = [] } = useTransactions();
  const addTxMutation = useAddTransaction();
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isTxOpen, setIsTxOpen] = useState(false);

  const currentMonthKey = format(new Date(), "yyyy-MM");
  const currencySymbol = "₹";

  return (
    <SubpageLayout
      appBarTitle="Analytics"
      backHref="/money"
      backLabel="Money"
      title="Spend Analytics & Velocity"
      badge="Telemetry Engine"
      badgeColorClass="bg-purple-400/20 text-purple-700 dark:text-purple-300 border-purple-500/30"
      subtitle="Visual breakdown, cash velocity, category distribution & payment methods"
      icon={BarChart2}
      rightAction={
        <button
          type="button"
          onClick={() => {
            soundFX.playPop();
            soundFX.vibrate(15);
            setIsExportOpen(true);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#161514] bg-[#03D26F] text-[#161514] font-heading font-black text-xs shadow-[2px_2px_0px_0px_#161514] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431] focus-visible:ring-offset-2"
        >
          <FileDown className="size-3.5 stroke-[2.5]" />
          <span>Export PDF</span>
        </button>
      }
    >
      <AnalyticsTabView
        transactions={transactions}
        categories={categories}
        currencySymbol={currencySymbol}
        targetMonthKey={currentMonthKey}
        onOpenAddTransaction={() => setIsTxOpen(true)}
      />

      {isExportOpen && (
        <PDFExportModal
          open={isExportOpen}
          onOpenChange={setIsExportOpen}
          transactions={transactions}
          categories={categories}
          currentMonthKey={currentMonthKey}
          currencySymbol={currencySymbol}
        />
      )}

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
    </SubpageLayout>
  );
}

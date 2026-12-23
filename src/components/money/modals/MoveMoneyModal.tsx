"use client";

import React, { useState } from "react";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { NeobrutalistSelect } from "@/components/shared/NeobrutalistSelect";
import { type Category } from "@/types";
import { ArrowRightLeft, ArrowDownUp, RefreshCw } from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { strobiToast, toast } from "@/lib/utils/toasts";

interface MoveMoneyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  currencySymbol: string;
  onExecuteTransfer: (
    sourceCatId: string,
    destCatId: string,
    amount: number,
    note?: string
  ) => Promise<void>;
}

const QUICK_AMOUNTS = [100, 500, 1000, 2000, 5000];

export function MoveMoneyModal({
  open,
  onOpenChange,
  categories,
  currencySymbol,
  onExecuteTransfer,
}: MoveMoneyModalProps) {
  const expenseCategories = React.useMemo(
    () => categories.filter((c) => !c.archived),
    [categories]
  );

  const [fromCatId, setFromCatId] = useState(expenseCategories[0]?.id || "");
  const [toCatId, setToCatId] = useState(
    expenseCategories[1]?.id || expenseCategories[0]?.id || ""
  );
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    if (expenseCategories.length > 0) {
      if (!fromCatId || !expenseCategories.some((c) => c.id === fromCatId)) {
        setFromCatId(expenseCategories[0].id);
      }
      if (!toCatId || !expenseCategories.some((c) => c.id === toCatId)) {
        setToCatId(expenseCategories[1]?.id || expenseCategories[0].id);
      }
    }
  }, [expenseCategories, fromCatId, toCatId]);

  const handleSwap = () => {
    soundFX.playClick();
    setFromCatId(toCatId);
    setToCatId(fromCatId);
  };

  const handleAddAmount = (addVal: number) => {
    soundFX.playKeypadBeep();
    setAmount(String((Number(amount) || 0) + addVal));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);

    if (!numAmount || numAmount <= 0) {
      toast.error("Enter a valid transfer amount");
      return;
    }
    if (!fromCatId || !toCatId) {
      toast.error("Choose both envelopes");
      return;
    }
    if (fromCatId === toCatId) {
      toast.error("Pick two different envelopes");
      return;
    }

    try {
      setIsSubmitting(true);
      await onExecuteTransfer(fromCatId, toCatId, numAmount, note.trim() || undefined);
      soundFX.playCashRegister();
      onOpenChange(false);
      setAmount("");
      setNote("");
    } catch {
      strobiToast.error("Couldn't complete transfer");
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectOptions = expenseCategories.map((c) => ({
    value: c.id,
    label: c.name,
    icon: c.icon,
    badge: c.monthlyBudget ? `${currencySymbol}${c.monthlyBudget.toLocaleString()}` : undefined,
  }));

  return (
    <ResponsiveFormContainer
      open={open}
      onOpenChange={onOpenChange}
      title="Move money"
      description="Shift budget between envelopes cleanly"
    >
      <form onSubmit={handleSubmit} className="space-y-5 pt-1">
        {/* Source & Destination Card */}
        <div className="rounded-[24px] bg-[#FAF7F2] dark:bg-[#24211E] p-4 space-y-2">
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#6F6A62] block">
              From envelope
            </label>
            <NeobrutalistSelect
              value={fromCatId}
              onChange={setFromCatId}
              options={selectOptions}
              placeholder="Select source"
            />
          </div>

          <div className="flex justify-center py-1">
            <button
              type="button"
              onClick={handleSwap}
              className="h-8 px-3 rounded-full bg-white text-[#1B1917] text-[12px] font-semibold shadow-[0_2px_8px_rgba(27,25,23,0.06)] active:scale-95 transition-transform inline-flex items-center gap-1.5 cursor-pointer"
              title="Swap envelopes"
            >
              <ArrowDownUp className="size-3.5" />
              <span>Swap</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#6F6A62] block">
              To envelope
            </label>
            <NeobrutalistSelect
              value={toCatId}
              onChange={setToCatId}
              options={selectOptions}
              placeholder="Select destination"
            />
          </div>
        </div>

        {/* Amount */}
        <div className="space-y-2.5">
          <label
            htmlFor="move-amount"
            className="text-[12px] font-semibold text-[#6F6A62] block"
          >
            Amount ({currencySymbol})
          </label>
          <div className="relative">
            <span className="absolute left-5 top-1/2 -translate-y-1/2 font-heading text-[28px] text-[#1B1917]/50">
              {currencySymbol}
            </span>
            <input
              id="move-amount"
              type="number"
              step="any"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full h-16 pl-12 pr-5 rounded-[22px] bg-[#FAF7F2] dark:bg-[#24211E] font-heading text-[34px] text-[#1B1917] dark:text-[#FAF7F2] outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => handleAddAmount(amt)}
                className="h-8 px-3 rounded-full bg-[#EFECE6] hover:bg-[var(--pastel-mint)] text-[#1B1917] font-mono text-[12px] font-semibold active:scale-95 transition-all cursor-pointer"
              >
                +{currencySymbol}
                {amt.toLocaleString()}
              </button>
            ))}
            {amount && (
              <button
                type="button"
                onClick={() => setAmount("")}
                className="h-8 px-3 rounded-full bg-[#FDECEC] text-[#B42318] text-[12px] font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Optional Note */}
        <div className="space-y-1.5">
          <label htmlFor="move-note" className="text-[12px] font-semibold text-[#6F6A62] block">
            Note (optional)
          </label>
          <input
            id="move-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Weekend rebalance"
            className="w-full h-11 px-4 rounded-full bg-[#FAF7F2] dark:bg-[#24211E] text-[14px] text-[#1B1917] dark:text-[#FAF7F2] outline-none"
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting || !amount || Number(amount) <= 0}
          className="w-full h-12 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-40"
        >
          {isSubmitting ? (
            <>
              <RefreshCw className="size-4 animate-spin" />
              <span>Transferring…</span>
            </>
          ) : (
            <>
              <ArrowRightLeft className="size-4" />
              <span>Transfer funds</span>
            </>
          )}
        </button>
      </form>
    </ResponsiveFormContainer>
  );
}

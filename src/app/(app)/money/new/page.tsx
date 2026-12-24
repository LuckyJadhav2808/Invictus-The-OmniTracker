"use client";

import { useState, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { X, ChevronDown, Check, Sparkles } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import { useCategories, useAddTransaction } from "@/lib/queries/money";
import { categorizeTransaction } from "@/lib/finance/categorize-transaction";
import { parseSmartIntent } from "@/lib/nlp/smart-intent-parser";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

const METHODS = ["UPI", "Cash", "Card"];

function NewMoneyEntryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: categories = [] } = useCategories();
  const addTx = useAddTransaction();

  const todayStr = new Date().toISOString().split("T")[0];

  const [type, setType] = useState<"expense" | "income">(
    searchParams.get("type") === "income" ? "income" : "expense"
  );
  const [amount, setAmount] = useState(() => {
    const raw = searchParams.get("amount");
    return raw && Number(raw) > 0 ? raw : "";
  });
  const [note, setNote] = useState(() => searchParams.get("note") || "");
  const [categoryId, setCategoryId] = useState(() => searchParams.get("categoryId") || "");
  const [manualCategoryPicked, setManualCategoryPicked] = useState(() =>
    Boolean(searchParams.get("categoryId"))
  );
  const [autoMatchedLabel, setAutoMatchedLabel] = useState<string | null>(null);
  const [date, setDate] = useState(() => searchParams.get("date") || todayStr);
  const [method, setMethod] = useState(() => {
    const raw = (searchParams.get("method") || "").toLowerCase();
    if (raw === "cash") return "Cash";
    if (raw === "card") return "Card";
    return "UPI";
  });
  const [openSheet, setOpenSheet] = useState<"category" | "date" | "method" | null>(null);
  const nlpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const relevantCats = categories.filter((c) => c.type === type);
  const activeCat =
    categories.find((c) => c.id === categoryId) || relevantCats[0] || categories[0];

  const handleNoteChange = useCallback(
    (val: string) => {
      setNote(val);
      if (nlpTimerRef.current) clearTimeout(nlpTimerRef.current);
      nlpTimerRef.current = setTimeout(() => {
        const clean = val.trim();
        if (clean.length < 2) {
          setAutoMatchedLabel(null);
          return;
        }

        // Auto-extract amount only when user hasn't entered one yet
        if (!amount) {
          const intent = parseSmartIntent(clean);
          if (intent.domain === "MONEY_EXPENSE" && intent.expense?.amount && intent.expense.amount > 0) {
            setAmount(String(intent.expense.amount));
          }
          if (intent.expense?.date) {
            setDate(intent.expense.date);
          }
        }

        // Auto-categorize via unified pipeline unless user manually picked a category
        if (!manualCategoryPicked && categories.length > 0) {
          const match = categorizeTransaction(clean, categories, type);
          if (match) {
            setCategoryId(match.categoryId);
            if (match.type !== type) {
              setType(match.type);
            }
            setAutoMatchedLabel(match.categoryName);
          } else {
            setAutoMatchedLabel(null);
          }
        }
      }, 220);
    },
    [amount, categories, manualCategoryPicked, type]
  );

  const numericAmount = parseFloat(amount) || 0;
  const canSave = numericAmount > 0 && !addTx.isPending;

  const dateLabel =
    date === todayStr
      ? "Today"
      : new Date(date + "T00:00:00").toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });

  const handleSave = async () => {
    if (!canSave) return;
    soundFX.playCompleteChime();
    try {
      await addTx.mutateAsync({
        amount: numericAmount,
        type,
        categoryId: activeCat?.id || "general",
        date,
        note: note.trim() || activeCat?.name || (type === "income" ? "Income" : "Expense"),
        paymentMethod: method.toLowerCase(),
      } as any);
      strobiToast.money(
        `${type === "income" ? "+" : "-"}₹${numericAmount.toLocaleString("en-IN")} logged`
      );
      router.push("/money");
    } catch {
      strobiToast.error("Couldn't save entry");
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)] text-ink pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[560px] px-5 pt-4 space-y-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.back();
            }}
            aria-label="Close"
            className="size-11 rounded-full bg-surface flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <X className="size-5 text-ink stroke-[2.4]" />
          </button>

          <span className="text-[15.5px] font-medium text-[#1B1917]/75">New entry</span>

          <button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className={cn(
              "h-11 px-5 rounded-full text-[14.5px] font-semibold transition-all cursor-pointer",
              canSave
                ? "bg-[#1B1917] text-white active:scale-95"
                : "bg-surface/60 text-[#1B1917]/40 cursor-not-allowed"
            )}
          >
            {addTx.isPending ? "Saving…" : "Save"}
          </button>
        </header>

        {/* Expense / Income Pill Toggle */}
        <div className="grid grid-cols-2 rounded-full bg-surface/65 p-1">
          {(["expense", "income"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setType(t);
                setCategoryId("");
                setManualCategoryPicked(false);
                setAutoMatchedLabel(null);
              }}
              className={cn(
                "h-10 rounded-full text-[14px] font-semibold capitalize transition-all cursor-pointer",
                type === t ? "bg-[#1B1917] text-white" : "text-[#1B1917]/70"
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Giant Inline Amount Input */}
        <section className="flex items-baseline gap-2 pt-1">
          <span className="font-heading text-[48px] leading-none text-[#1B1917]/60">₹</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            autoFocus
            className="w-full bg-transparent font-heading text-[60px] sm:text-[68px] leading-none tracking-[-0.02em] text-ink placeholder:text-[#1B1917]/30 outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
        </section>

        {/* Note */}
        <section className="space-y-2">
          <label htmlFor="tx-note" className="block text-[15px] font-semibold text-ink">
            Note
          </label>
          <input
            id="tx-note"
            type="text"
            value={note}
            onChange={(e) => handleNoteChange(e.target.value)}
            placeholder={type === "income" ? "Salary, freelance…" : "Coffee 149, Swiggy lunch, Uber…"}
            className="w-full h-13 rounded-[18px] bg-surface px-4 text-[15px] font-medium text-ink placeholder:text-[#8E877E] outline-none shadow-[0_2px_8px_rgba(23,21,19,0.04)]"
          />
        </section>

        {/* Single Grouped White Settings Card */}
        <section className="rounded-[24px] bg-surface divide-y divide-[#F0ECE6] shadow-[0_2px_10px_rgba(23,21,19,0.04)] overflow-hidden">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setOpenSheet("category");
            }}
            className="w-full px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-surface-hover"
          >
            <span className="text-[15.5px] font-medium text-ink">Category</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-recessed px-3.5 py-1.5 text-[13.5px] font-semibold text-ink">
              {autoMatchedLabel && !manualCategoryPicked && (
                <Sparkles className="size-3.5 text-[#2F855A] shrink-0" aria-label="Auto-categorized" />
              )}
              <span>{activeCat?.name || "General"}</span>
              <ChevronDown className="size-3.5 stroke-[2.4]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setOpenSheet("date");
            }}
            className="w-full px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-surface-hover"
          >
            <span className="text-[15.5px] font-medium text-ink">Date</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-recessed px-3.5 py-1.5 text-[13.5px] font-semibold text-ink">
              <span>{dateLabel}</span>
              <ChevronDown className="size-3.5 stroke-[2.4]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setOpenSheet("method");
            }}
            className="w-full px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-surface-hover"
          >
            <span className="text-[15.5px] font-medium text-ink">Method</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-recessed px-3.5 py-1.5 text-[13.5px] font-semibold text-ink">
              <span>{method}</span>
              <ChevronDown className="size-3.5 stroke-[2.4]" />
            </span>
          </button>
        </section>
      </div>

      {/* Category Sheet */}
      <BottomSheet open={openSheet === "category"} onOpenChange={(o) => !o && setOpenSheet(null)} title="Category">
        <div className="divide-y divide-[#F0ECE6] py-1 max-h-[55vh] overflow-y-auto">
          {(relevantCats.length > 0 ? relevantCats : categories).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setCategoryId(c.id);
                setManualCategoryPicked(true);
                setAutoMatchedLabel(null);
                setOpenSheet(null);
              }}
              className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[15px] font-medium text-ink">{c.name}</span>
              {activeCat?.id === c.id && <Check className="size-4 text-ink stroke-[2.6]" />}
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* Date Sheet */}
      <BottomSheet open={openSheet === "date"} onOpenChange={(o) => !o && setOpenSheet(null)} title="Date">
        <div className="space-y-3 py-1">
          <button
            type="button"
            onClick={() => {
              setDate(todayStr);
              setOpenSheet(null);
            }}
            className="w-full h-11 rounded-full bg-surface-recessed text-ink text-[14px] font-semibold cursor-pointer"
          >
            Today
          </button>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 text-[15px] font-medium text-ink outline-none"
          />
          <button
            type="button"
            onClick={() => setOpenSheet(null)}
            className="w-full h-11 rounded-full bg-[#1B1917] text-white text-[14px] font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </BottomSheet>

      {/* Method Sheet */}
      <BottomSheet open={openSheet === "method"} onOpenChange={(o) => !o && setOpenSheet(null)} title="Payment method">
        <div className="divide-y divide-[#F0ECE6] py-1">
          {METHODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setMethod(m);
                setOpenSheet(null);
              }}
              className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[15px] font-medium text-ink">{m}</span>
              {method === m && <Check className="size-4 text-ink stroke-[2.6]" />}
            </button>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}

export default function NewMoneyEntryPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)]" />}>
      <NewMoneyEntryContent />
    </Suspense>
  );
}

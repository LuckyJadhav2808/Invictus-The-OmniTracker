"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { endOfMonth, differenceInCalendarDays } from "date-fns";
import { ChevronLeft } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import { useBudgetPreferences, useUpdateBudgetPreferences } from "@/lib/queries/money";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

function AllowancePageContent() {
  const router = useRouter();
  const { data: prefs } = useBudgetPreferences();
  const updatePrefs = useUpdateBudgetPreferences();

  const [upi, setUpi] = useState("10000");
  const [cash, setCash] = useState("5000");
  const [rollover, setRollover] = useState(true);

  useEffect(() => {
    if (!prefs) return;
    if (prefs.upiBudget != null) setUpi(String(prefs.upiBudget));
    if (prefs.cashBudget != null) setCash(String(prefs.cashBudget));
    if (prefs.enableRollover != null) setRollover(Boolean(prefs.enableRollover));
  }, [prefs]);

  const total = (Number(upi) || 0) + (Number(cash) || 0);
  const daysLeft = Math.max(1, differenceInCalendarDays(endOfMonth(new Date()), new Date()) + 1);
  const safeDaily = Math.round(total / daysLeft);

  const handleSave = async () => {
    soundFX.playCompleteChime();
    try {
      await updatePrefs.mutateAsync({
        upiBudget: Number(upi) || 0,
        cashBudget: Number(cash) || 0,
        enableRollover: rollover,
        customDailyBudget: null,
      } as any);
      strobiToast.money("Allowance updated");
      router.back();
    } catch {
      strobiToast.error("Couldn't save allowance");
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[560px] px-5 pt-4 space-y-6">
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.back();
            }}
            aria-label="Go back"
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>

          <button
            type="button"
            disabled={updatePrefs.isPending}
            onClick={handleSave}
            className="h-11 px-5 rounded-full bg-[#1B1917] text-white text-[14.5px] font-semibold active:scale-95 transition-transform cursor-pointer disabled:opacity-40"
          >
            Save
          </button>
        </header>

        <section className="space-y-1.5">
          <h1 className="font-heading text-[52px] sm:text-[60px] leading-[1.05] tracking-[-0.02em] text-[#1B1917]">
            Allowance
          </h1>
          <p className="text-[14px] font-medium text-[#1B1917]/75">
            Monthly UPI &amp; cash limits
          </p>
        </section>

        <section className="rounded-[24px] bg-white p-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="upi-input" className="text-[14px] font-semibold text-[#1B1917]">
              UPI / Digital limit (₹)
            </label>
            <input
              id="upi-input"
              type="number"
              inputMode="numeric"
              value={upi}
              onChange={(e) => setUpi(e.target.value)}
              className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 font-mono text-[16px] font-semibold text-[#1B1917] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cash-input" className="text-[14px] font-semibold text-[#1B1917]">
              Cash limit (₹)
            </label>
            <input
              id="cash-input"
              type="number"
              inputMode="numeric"
              value={cash}
              onChange={(e) => setCash(e.target.value)}
              className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 font-mono text-[16px] font-semibold text-[#1B1917] outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setRollover((v) => !v);
            }}
            className="w-full pt-2 flex items-center justify-between cursor-pointer"
          >
            <span className="text-[15px] font-medium text-[#1B1917]">Roll over unspent balance</span>
            <span
              className={cn(
                "w-12 h-7 rounded-full p-0.5 transition-colors flex items-center",
                rollover ? "bg-[#1B1917] justify-end" : "bg-[#E7E1D8] justify-start"
              )}
            >
              <span className="size-6 rounded-full bg-white shadow-xs" />
            </span>
          </button>
        </section>

        <section className="grid grid-cols-2 gap-3.5">
          <div className="rounded-[24px] bg-white p-5">
            <div className="font-heading text-[34px] leading-none text-[#1B1917] tabular-nums">
              ₹{total.toLocaleString("en-IN")}
            </div>
            <p className="text-[13px] font-medium text-[#57524C] mt-1.5">monthly total</p>
          </div>
          <div className="rounded-[24px] bg-white p-5">
            <div className="font-heading text-[34px] leading-none text-[#1B1917] tabular-nums">
              ₹{safeDaily.toLocaleString("en-IN")}
            </div>
            <p className="text-[13px] font-medium text-[#57524C] mt-1.5">daily pace</p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function AllowancePage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)]" />}>
      <AllowancePageContent />
    </Suspense>
  );
}

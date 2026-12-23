"use client";

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, MoreHorizontal, Plus, Repeat, Trash2 } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import { useSubscriptions, useAddSubscription, useDeleteSubscription } from "@/lib/queries/money";
import { SavingsGoals } from "@/components/money/SavingsGoals";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

const POPULAR_SERVICES = [
  { name: "Spotify Premium", amount: 119, day: 1 },
  { name: "YouTube Premium", amount: 149, day: 18 },
  { name: "Netflix Basic", amount: 199, day: 5 },
  { name: "Amazon Prime", amount: 299, day: 12 },
  { name: "ChatGPT Plus", amount: 1999, day: 1 },
  { name: "Gym Membership", amount: 1500, day: 1 },
];

function CalendarCycleSticker() {
  return (
    <svg width="78" height="78" viewBox="0 0 84 84" fill="none" className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]" aria-hidden="true">
      <rect x="10" y="14" width="64" height="58" rx="16" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="10" />
      <rect x="12" y="16" width="60" height="54" rx="14" fill="#B5EBC5" stroke="#1B1917" strokeWidth="2.4" />
      <path d="M12 31H72" stroke="#1B1917" strokeWidth="2.4" />
      <circle cx="42" cy="49" r="12" fill="#E6BA62" stroke="#1B1917" strokeWidth="2.2" />
      <path d="M37 49C37 46.2 39.2 44 42 44C44.5 44 46.6 45.8 46.9 48.2" stroke="#1B1917" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function SubscriptionsPageContent() {
  const router = useRouter();
  const { data: subscriptions = [] } = useSubscriptions();
  const addSub = useAddSubscription();
  const deleteSub = useDeleteSubscription();

  const [activeTab, setActiveTab] = useState<"active" | "reserves">("active");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [billingDay, setBillingDay] = useState("1");

  type SubscriptionRow = {
    id: string;
    name: string;
    amount?: number;
    billingCycle?: string;
    billingDay?: number;
  };
  const typedSubscriptions = subscriptions as SubscriptionRow[];
  const monthlyBurn = typedSubscriptions.reduce((s, sub) => s + Number(sub.amount || 0), 0);
  const annualTotal = monthlyBurn * 12;

  const handleAdd = async (svcName: string, svcAmount: number, day: number) => {
    soundFX.playCompleteChime();
    try {
      await addSub.mutateAsync({
        name: svcName,
        amount: svcAmount,
        billingCycle: "monthly",
        nextBillingDate: new Date().toISOString().split("T")[0],
        active: true,
        billingDay: day,
      } as any);
      strobiToast.money(`Added ${svcName}`);
      setName("");
      setAmount("");
      setIsAddOpen(false);
    } catch {
      strobiToast.error("Couldn't add subscription");
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[960px] px-5 sm:px-8 pt-4 space-y-6">
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/money");
            }}
            aria-label="Back to Money"
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>

          <button
            type="button"
            aria-label="Add recurring service"
            onClick={() => {
              soundFX.playPop();
              setIsAddOpen(true);
            }}
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <MoreHorizontal className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>
        </header>

        <section className="flex items-start justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <h1 className="font-heading text-[48px] sm:text-[60px] leading-[1.05] tracking-[-0.02em] text-[#1B1917]">
              Subscriptions
            </h1>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setIsAddOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] cursor-pointer"
            >
              <Repeat className="size-3.5 stroke-[2.2]" />
              <span>Add from popular</span>
            </button>
            <p className="text-[13.5px] font-medium text-[#1B1917]/75">
              ₹{Math.round(monthlyBurn).toLocaleString("en-IN")} / mo · {subscriptions.length} Active
            </p>
          </div>
          <div className="rotate-6 shrink-0">
            <CalendarCycleSticker />
          </div>
        </section>

        <nav aria-label="Subscriptions view" className="grid grid-cols-2 border-b border-[#1B1917]/15">
          {(["active", "reserves"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setActiveTab(tab);
              }}
              className={cn(
                "pb-3 text-center text-[15.5px] font-semibold border-b-2 transition-colors cursor-pointer",
                activeTab === tab
                  ? "text-[#1B1917] border-[#1B1917]"
                  : "text-[#1B1917]/55 border-transparent"
              )}
            >
              {tab === "active" ? "Active" : "Reserves"}
            </button>
          ))}
        </nav>

        {activeTab === "active" ? (
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setIsAddOpen(true);
              }}
              className="w-full rounded-[24px] bg-white p-5 flex items-center gap-4 text-left active:scale-[0.985] transition-transform cursor-pointer"
            >
              <span className="size-11 rounded-full bg-[#1B1917] text-white flex items-center justify-center shrink-0">
                <Plus className="size-5 stroke-[2.4]" />
              </span>
              <span>
                <span className="block text-[16px] font-semibold text-[#1B1917]">Add recurring service</span>
                <span className="block text-[13.5px] text-[#57524C]">Track renewals and monthly burn</span>
              </span>
            </button>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="rounded-[24px] bg-white p-5">
                <div className="font-heading text-[36px] sm:text-[42px] leading-none text-[#1B1917] tabular-nums">
                  ₹{Math.round(monthlyBurn).toLocaleString("en-IN")}
                </div>
                <p className="text-[13px] font-medium text-[#57524C] mt-1.5">monthly burn</p>
              </div>
              <div className="rounded-[24px] bg-white p-5">
                <div className="font-heading text-[36px] sm:text-[42px] leading-none text-[#1B1917] tabular-nums">
                  ₹{Math.round(annualTotal).toLocaleString("en-IN")}
                </div>
                <p className="text-[13px] font-medium text-[#57524C] mt-1.5">annualized total</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[#1B1917]">Active Services</h2>
                <span className="font-mono text-[12px] text-[#1B1917]/65">{subscriptions.length} active</span>
              </div>

              {subscriptions.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {typedSubscriptions.map((sub) => (
                    <div key={sub.id} className="rounded-[22px] bg-white p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="size-10 rounded-full bg-[#F2EEE8] flex items-center justify-center shrink-0">
                          <Repeat className="size-4 text-[#1B1917]" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[15px] font-semibold text-[#1B1917] truncate">{sub.name}</p>
                          <p className="font-mono text-[12px] text-[#57524C]">
                            {sub.billingCycle || "monthly"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <p className="font-heading text-[22px] leading-none text-[#1B1917]">
                            ₹{Math.round(Number(sub.amount || 0)).toLocaleString("en-IN")}
                          </p>
                          <p className="font-mono text-[11px] text-[#57524C]">/ month</p>
                        </div>
                        <button
                          type="button"
                          aria-label="Remove subscription"
                          onClick={() => {
                            deleteSub.mutate(sub.id);
                            strobiToast.money(`Removed ${sub.name}`);
                          }}
                          className="size-7 rounded-full hover:bg-[#FDECEC] text-[#8E877E] hover:text-[#B42318] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <h2 className="text-[16px] font-semibold text-[#1B1917]">Popular Services</h2>
              <div className="flex flex-wrap gap-2">
                {POPULAR_SERVICES.map((svc) => (
                  <button
                    key={svc.name}
                    type="button"
                    onClick={() => handleAdd(svc.name, svc.amount, svc.day)}
                    className="h-10 px-4 rounded-full bg-white text-[13px] font-semibold text-[#1B1917] hover:bg-[#FAF7F2] active:scale-95 transition-all cursor-pointer"
                  >
                    + {svc.name} <span className="font-mono font-medium text-[#57524C]">₹{svc.amount.toLocaleString("en-IN")}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-[24px] bg-white p-4">
            <SavingsGoals />
          </div>
        )}
      </div>

      <BottomSheet open={isAddOpen} onOpenChange={setIsAddOpen} title="Add recurring service">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !amount) return;
            handleAdd(name.trim(), Number(amount), parseInt(billingDay, 10) || 1);
          }}
          className="space-y-3 py-1"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Service name (e.g. Spotify)"
            className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 text-[15px] font-medium text-[#1B1917] outline-none"
            required
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount (₹)"
              className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 text-[15px] font-medium text-[#1B1917] outline-none"
              required
            />
            <input
              type="number"
              min={1}
              max={31}
              value={billingDay}
              onChange={(e) => setBillingDay(e.target.value)}
              placeholder="Billing day"
              className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 text-[15px] font-medium text-[#1B1917] outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#1B1917] text-white text-[14.5px] font-semibold cursor-pointer"
          >
            Save subscription
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}

export default function SubscriptionsPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)]" />}>
      <SubscriptionsPageContent />
    </Suspense>
  );
}

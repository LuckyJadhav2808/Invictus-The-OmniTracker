"use client";

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Plus, Check, Trash2 } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import { useWhoOwesWhoStore } from "@/store/who-owes-who-store";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

function SplitsPageContent() {
  const router = useRouter();
  const { ious, addIOU, settleIOU, deleteIOU } = useWhoOwesWhoStore();

  const [activeTab, setActiveTab] = useState<"lent" | "borrowed">("lent");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [person, setPerson] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const owedToMe = ious
    .filter((i) => i.status !== "settled" && i.type === "lent")
    .reduce((s, i) => s + Number(i.amount || 0), 0);
  const iOwe = ious
    .filter((i) => i.status !== "settled" && i.type === "borrowed")
    .reduce((s, i) => s + Number(i.amount || 0), 0);

  const visible = ious.filter((i) => i.type === activeTab);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!person.trim() || !amount) return;
    soundFX.playCompleteChime();
    addIOU({
      personName: person.trim(),
      amount: Number(amount),
      type: activeTab,
      description: note.trim() || "Split bill",
    });
    strobiToast.money("Split recorded");
    setPerson("");
    setAmount("");
    setNote("");
    setIsAddOpen(false);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[760px] px-5 sm:px-8 pt-4 space-y-6">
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
            onClick={() => {
              soundFX.playPop();
              setIsAddOpen(true);
            }}
            className="h-11 px-4 rounded-full bg-[#1B1917] text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="size-4 stroke-[2.5]" />
            <span>Add IOU</span>
          </button>
        </header>

        <section className="space-y-1.5">
          <h1 className="font-heading text-[52px] sm:text-[60px] leading-[0.95] tracking-[-0.02em] text-[#1B1917]">
            Splits
          </h1>
          <p className="text-[14px] font-medium text-[#1B1917]/75">
            Track shared bills and quick IOUs
          </p>
        </section>

        <section className="grid grid-cols-2 gap-3.5">
          <div className="rounded-[24px] bg-white p-5">
            <div className="font-heading text-[36px] leading-none text-[#167A45] tabular-nums">
              ₹{Math.round(owedToMe).toLocaleString("en-IN")}
            </div>
            <p className="text-[13px] font-medium text-[#57524C] mt-1.5">owed to you</p>
          </div>
          <div className="rounded-[24px] bg-white p-5">
            <div className="font-heading text-[36px] leading-none text-[#B42318] tabular-nums">
              ₹{Math.round(iOwe).toLocaleString("en-IN")}
            </div>
            <p className="text-[13px] font-medium text-[#57524C] mt-1.5">you owe</p>
          </div>
        </section>

        <nav className="grid grid-cols-2 border-b border-[#1B1917]/15">
          {([
            { id: "lent", label: "They owe me" },
            { id: "borrowed", label: "I owe" },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setActiveTab(tab.id);
              }}
              className={cn(
                "pb-3 text-center text-[15.5px] font-semibold border-b-2 transition-colors cursor-pointer",
                activeTab === tab.id
                  ? "text-[#1B1917] border-[#1B1917]"
                  : "text-[#1B1917]/55 border-transparent"
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="space-y-2.5">
          {visible.length === 0 ? (
            <div className="rounded-[24px] bg-white p-8 text-center text-[14.5px] text-[#57524C]">
              All square here.
            </div>
          ) : (
            visible.map((iou) => (
              <div
                key={iou.id}
                className={cn(
                  "rounded-[22px] bg-white px-4 py-3.5 flex items-center justify-between gap-3",
                  iou.status === "settled" && "opacity-60"
                )}
              >
                <div className="min-w-0">
                  <p className={cn("text-[15px] font-semibold truncate", iou.status === "settled" && "line-through")}>
                    {iou.personName}
                  </p>
                  <p className="text-[12.5px] text-[#57524C] truncate">{iou.description || "Split bill"}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[14.5px] font-semibold tabular-nums">
                    ₹{Math.round(Number(iou.amount || 0)).toLocaleString("en-IN")}
                  </span>
                  {iou.status !== "settled" && (
                    <button
                      type="button"
                      aria-label="Mark settled"
                      onClick={() => {
                        soundFX.playCompleteChime();
                        settleIOU(iou.id);
                        strobiToast.money(`Settled with ${iou.personName}`);
                      }}
                      className="size-8 rounded-full bg-[#E5F7EB] text-[#167A45] flex items-center justify-center cursor-pointer"
                    >
                      <Check className="size-4 stroke-[2.5]" />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Delete IOU"
                    onClick={() => {
                      deleteIOU(iou.id);
                      strobiToast.money("Deleted");
                    }}
                    className="size-8 rounded-full hover:bg-[#FDECEC] text-[#8E877E] hover:text-[#B42318] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <BottomSheet open={isAddOpen} onOpenChange={setIsAddOpen} title="Add split / IOU">
        <form onSubmit={handleAdd} className="space-y-3 py-1">
          <input
            type="text"
            value={person}
            onChange={(e) => setPerson(e.target.value)}
            placeholder="Person name"
            className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 text-[15px] font-medium text-[#1B1917] outline-none"
            required
          />
          <input
            type="number"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount (₹)"
            className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 text-[15px] font-medium text-[#1B1917] outline-none"
            required
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason (optional)"
            className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 text-[15px] font-medium text-[#1B1917] outline-none"
          />
          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#1B1917] text-white text-[14.5px] font-semibold cursor-pointer"
          >
            Save IOU
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}

export default function SplitsPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)]" />}>
      <SplitsPageContent />
    </Suspense>
  );
}

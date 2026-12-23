"use client";

import { useState, useMemo, Suspense } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { format } from "date-fns";
import { ChevronLeft, MoreHorizontal, Plus, Layers, Tag, Trash2 } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import {
  useCategories,
  useTransactions,
  useAddCategory,
  useUpdateCategory,
  useDeleteCategory,
} from "@/lib/queries/money";
import { BUDGET_CATEGORY_TEMPLATE_PACKS } from "@/lib/templates-data";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

const CategoryFormModal = dynamic(
  () => import("@/components/money/modals/CategoryFormModal").then((m) => m.CategoryFormModal),
  { ssr: false }
);

function SegmentedBar({ pct }: { pct: number }) {
  const filled = Math.min(10, Math.round(pct / 10));
  const color =
    pct >= 95 ? "bg-[#D93838]" : pct >= 70 ? "bg-[#E6BA62]" : pct >= 40 ? "bg-[#8FD1A2]" : "bg-[#67C7E4]";
  return (
    <div className="grid grid-cols-10 gap-1" aria-hidden="true">
      {Array.from({ length: 10 }).map((_, i) => (
        <span
          key={i}
          className={cn("h-2 rounded-full transition-colors", i < filled ? color : "bg-[#EDE9E3]")}
        />
      ))}
    </div>
  );
}

function EnvelopeSticker() {
  return (
    <svg width="84" height="72" viewBox="0 0 88 76" fill="none" className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]" aria-hidden="true">
      <rect x="10" y="20" width="66" height="44" rx="12" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="10" />
      <rect x="12" y="22" width="62" height="40" rx="10" fill="#B5EBC5" stroke="#1B1917" strokeWidth="2.4" />
      <path d="M14 25L43 45L72 25" stroke="#1B1917" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="66" cy="20" r="11" fill="#E6BA62" stroke="#1B1917" strokeWidth="2.2" />
      <path d="M66 15V25M61 20H71" stroke="#1B1917" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function CategoriesPageContent() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"active" | "packs">("active");
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const { data: categories = [] } = useCategories();
  const { data: transactions = [] } = useTransactions();
  const addCatMutation = useAddCategory();
  const updateCatMutation = useUpdateCategory();
  const deleteCatMutation = useDeleteCategory();

  const currentMonthStr = format(new Date(), "yyyy-MM");
  const monthLabel = format(new Date(), "MMMM");

  const spendMap = useMemo(() => {
    const map = new Map<string, number>();
    transactions.forEach((tx) => {
      if (tx.date?.startsWith(currentMonthStr)) {
        map.set(tx.categoryId, (map.get(tx.categoryId) || 0) + Number(tx.amount || 0));
      }
    });
    return map;
  }, [transactions, currentMonthStr]);

  const totalCap = categories.reduce((s, c) => s + (c.monthlyBudget || 3000), 0);
  const totalUsed = categories.reduce((s, c) => s + (spendMap.get(c.id) || 0), 0);
  const remaining = Math.max(0, totalCap - totalUsed);
  const usedPct = totalCap > 0 ? Math.round((totalUsed / totalCap) * 100) : 0;

  const handleApplyPack = async (pack: (typeof BUDGET_CATEGORY_TEMPLATE_PACKS)[number]) => {
    soundFX.playCompleteChime();
    try {
      for (const item of pack.items) {
        await addCatMutation.mutateAsync({
          name: item.title,
          type: "expense",
          color: "mint",
          icon: "Wallet",
          monthlyBudget: 3000,
          templatePackId: pack.id,
        } as any);
      }
      strobiToast.money(`Installed ${pack.name}`);
      setActiveTab("active");
    } catch {
      strobiToast.error("Failed to install pack");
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
            aria-label="Add envelope"
            onClick={() => {
              soundFX.playPop();
              setEditingCategory(null);
              setIsCatModalOpen(true);
            }}
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <MoreHorizontal className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>
        </header>

        <section className="flex items-start justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <h1 className="font-heading text-[52px] sm:text-[60px] leading-[1.05] tracking-[-0.02em] text-[#1B1917]">
              Envelopes
            </h1>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setActiveTab("packs");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] cursor-pointer"
            >
              <Layers className="size-3.5 stroke-[2.2]" />
              <span>Apply starter pack</span>
            </button>
            <p className="text-[13.5px] font-medium text-[#1B1917]/75">
              {monthLabel} · {categories.length} Active Envelopes
            </p>
          </div>
          <div className="rotate-6 shrink-0">
            <EnvelopeSticker />
          </div>
        </section>

        <nav aria-label="Envelopes view" className="grid grid-cols-2 border-b border-[#1B1917]/15">
          {(["active", "packs"] as const).map((tab) => (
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
              {tab === "active" ? "Active" : "Packs"}
            </button>
          ))}
        </nav>

        {activeTab === "active" ? (
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setEditingCategory(null);
                setIsCatModalOpen(true);
              }}
              className="w-full rounded-[24px] bg-white p-5 flex items-center gap-4 text-left active:scale-[0.985] transition-transform cursor-pointer"
            >
              <span className="size-11 rounded-full bg-[#1B1917] text-white flex items-center justify-center shrink-0">
                <Plus className="size-5 stroke-[2.4]" />
              </span>
              <span>
                <span className="block text-[16px] font-semibold text-[#1B1917]">Add category envelope</span>
                <span className="block text-[13.5px] text-[#57524C]">Track a new income or expense bucket</span>
              </span>
            </button>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="rounded-[24px] bg-white p-5">
                <div className="font-heading text-[36px] sm:text-[42px] leading-none text-[#1B1917] tabular-nums">
                  ₹{Math.round(remaining).toLocaleString("en-IN")}
                </div>
                <p className="text-[13px] font-medium text-[#57524C] mt-1.5">remaining across caps</p>
              </div>
              <div className="rounded-[24px] bg-white p-5">
                <div className="font-heading text-[36px] sm:text-[42px] leading-none text-[#1B1917] tabular-nums">
                  {usedPct}%
                </div>
                <p className="text-[13px] font-medium text-[#57524C] mt-1.5">monthly cap used</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[#1B1917]">Monthly Envelopes</h2>
                <span className="font-mono text-[12px] text-[#1B1917]/65">{categories.length} active</span>
              </div>

              {categories.length === 0 ? (
                <div className="rounded-[24px] bg-white p-8 text-center text-[14.5px] text-[#57524C]">
                  No envelopes yet. Switch to Packs to load starter buckets.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {categories.map((cat) => {
                    const spent = spendMap.get(cat.id) || 0;
                    const cap = cat.monthlyBudget || 3000;
                    const pct = cap > 0 ? Math.round((spent / cap) * 100) : 0;
                    const left = Math.max(0, cap - spent);
                    return (
                      <div key={cat.id} className="rounded-[22px] bg-white p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategory(cat);
                              setIsCatModalOpen(true);
                            }}
                            className="flex items-center gap-3 min-w-0 text-left cursor-pointer flex-1"
                          >
                            <span className="size-10 rounded-full bg-[#F2EEE8] flex items-center justify-center shrink-0">
                              <Tag className="size-4 text-[#1B1917]" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[15px] font-semibold text-[#1B1917] truncate">{cat.name}</p>
                              <p className="font-mono text-[12px] text-[#57524C]">
                                ₹{Math.round(spent).toLocaleString("en-IN")} / ₹{Math.round(cap).toLocaleString("en-IN")}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right">
                              <p className="font-heading text-[20px] leading-none text-[#1B1917]">
                                ₹{Math.round(left).toLocaleString("en-IN")}
                              </p>
                              <p className="font-mono text-[11px] text-[#57524C]">
                                {cat.type === "income" ? "in" : "left"} · {pct}%
                              </p>
                            </div>
                            <button
                              type="button"
                              aria-label="Delete envelope"
                              onClick={() => {
                                deleteCatMutation.mutate(cat.id);
                                strobiToast.money("Envelope removed");
                              }}
                              className="size-7 rounded-full hover:bg-[#FDECEC] text-[#8E877E] hover:text-[#B42318] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>
                        <SegmentedBar pct={pct} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {BUDGET_CATEGORY_TEMPLATE_PACKS.map((pack) => (
              <div key={pack.id} className="rounded-[24px] bg-white p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h3 className="text-[17px] font-semibold text-[#1B1917]">{pack.name}</h3>
                  <p className="text-[13px] text-[#57524C]">{pack.tagline}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {pack.items.map((item) => (
                      <span key={item.id} className="px-2.5 py-1 rounded-full bg-[#F2EEE8] text-[11.5px] font-medium text-[#1B1917]">
                        {item.title}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleApplyPack(pack)}
                  className="h-11 rounded-full bg-[#1B1917] text-white text-[13.5px] font-semibold cursor-pointer active:scale-95 transition-transform"
                >
                  Install pack
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {isCatModalOpen && (
        <CategoryFormModal
          open={isCatModalOpen}
          onOpenChange={setIsCatModalOpen}
          initialData={editingCategory}
          currencySymbol="₹"
          onSave={async (payload) => {
            if (payload.id) {
              await updateCatMutation.mutateAsync(payload as any);
              strobiToast.money("Envelope updated");
            } else {
              await addCatMutation.mutateAsync(payload as any);
              strobiToast.money("Envelope created");
            }
          }}
          onDelete={async (id) => {
            await deleteCatMutation.mutateAsync(id);
            strobiToast.money("Envelope removed");
          }}
        />
      )}
    </div>
  );
}

export default function CategoryEnvelopesPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)]" />}>
      <CategoriesPageContent />
    </Suspense>
  );
}

"use client";

import { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { Tag, Plus, Layers, Trash2 } from "lucide-react";
import { SubpageLayout } from "@/components/shared/SubpageLayout";
import { SubpageTwoTabs } from "@/components/shared/SubpageTwoTabs";
import { NeobrutalistEmptyCard } from "@/components/shared/NeobrutalistEmptyCard";
import { useCategories, useTransactions, useDeleteCategory, useAddCategory, useUpdateCategory } from "@/lib/queries/money";
import { BUDGET_CATEGORY_TEMPLATE_PACKS } from "@/lib/templates-data";
import { soundFX } from "@/components/shared/SoundFX";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

const CategoryFormModal = dynamic(
  () => import("@/components/money/modals/CategoryFormModal").then((m) => m.CategoryFormModal),
  { ssr: false }
);

export default function CategoryEnvelopesPage() {
  const [activeTab, setActiveTab] = useState<"envelopes" | "packs">("envelopes");
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const { data: categories = [] } = useCategories();
  const { data: transactions = [] } = useTransactions();
  const deleteCatMutation = useDeleteCategory();
  const addCatMutation = useAddCategory();
  const updateCatMutation = useUpdateCategory();

  const currentMonthStr = format(new Date(), "yyyy-MM");

  // Compute spend per category for current month
  const categorySpendMap = useMemo(() => {
    const map = new Map<string, number>();
    transactions.forEach((tx) => {
      if (tx.type === "expense" && tx.date?.startsWith(currentMonthStr)) {
        const curr = map.get(tx.categoryId) || 0;
        map.set(tx.categoryId, curr + Number(tx.amount || 0));
      }
    });
    return map;
  }, [transactions, currentMonthStr]);

  const handleApplyPack = async (pack: any) => {
    soundFX.playPop();
    soundFX.vibrate(20);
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
      toast.success(`Applied ${pack.name} envelopes!`);
    } catch {
      toast.error("Failed to apply category pack");
    }
  };

  return (
    <SubpageLayout
      appBarTitle="Categories"
      backHref="/money"
      backLabel="Money"
      title="Category Envelopes"
      badge="Zero-Based Envelopes"
      badgeColorClass="bg-amber-400/20 text-amber-700 dark:text-amber-300 border-amber-500/30"
      subtitle="Manage spending limits, monthly envelopes & curated template packs"
      icon={Tag}
      rightAction={
        <button
          type="button"
          onClick={() => {
            soundFX.playPop();
            soundFX.vibrate(15);
            setEditingCategory(null);
            setIsCatModalOpen(true);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#161514] bg-[#CEF431] text-[#161514] font-heading font-black text-xs shadow-[2px_2px_0px_0px_#161514] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431] focus-visible:ring-offset-2"
        >
          <Plus className="size-3.5 stroke-[3]" />
          <span>Add Envelope</span>
        </button>
      }
    >
      {/* 2-Tab Navigation */}
      <SubpageTwoTabs<"envelopes" | "packs">
        tabs={[
          { id: "envelopes", label: "Active Envelopes", count: categories.length },
          { id: "packs", label: "Envelope Packs" },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {isCatModalOpen && (
        <CategoryFormModal
          open={isCatModalOpen}
          onOpenChange={setIsCatModalOpen}
          initialData={editingCategory}
          currencySymbol="₹"
          onSave={async (payload) => {
            if (payload.id) {
              await updateCatMutation.mutateAsync(payload as any);
              toast.success("Envelope updated!");
            } else {
              await addCatMutation.mutateAsync(payload as any);
              toast.success("Envelope created!");
            }
          }}
          onDelete={async (id) => {
            await deleteCatMutation.mutateAsync(id);
            toast.success("Envelope removed");
          }}
        />
      )}

      {/* TAB 1: Active Envelopes */}
      {activeTab === "envelopes" && (
        <div className="space-y-3.5 animate-in fade-in duration-150">
          <div className="bg-card rounded-2xl p-4 sm:p-5 border border-border shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-black text-xs sm:text-sm uppercase tracking-wider text-foreground">
                Monthly Spending Envelopes
              </h3>
              <span className="text-[11px] font-mono text-muted-foreground">
                {format(new Date(), "MMMM yyyy")}
              </span>
            </div>

            {categories.length === 0 ? (
              <NeobrutalistEmptyCard
                icon={Tag}
                title="No category envelopes created"
                description="Switch to the Envelope Packs tab to install curated zero-based presets."
                actionLabel="Browse Envelope Packs"
                onAction={() => setActiveTab("packs")}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {categories.map((cat) => {
                  const spent = categorySpendMap.get(cat.id) || 0;
                  const budget = cat.monthlyBudget || 3000;
                  const pct = Math.min(100, Math.round((spent / budget) * 100));
                  const isOver = spent > budget;

                  return (
                    <div
                      key={cat.id}
                      className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-2 hover:border-foreground/30 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="size-7 rounded-lg bg-card border border-border flex items-center justify-center text-foreground font-black text-xs">
                            {cat.name.slice(0, 1)}
                          </div>
                          <div>
                            <h4 className="font-heading font-bold text-xs text-foreground">{cat.name}</h4>
                            <span className="text-[10px] font-mono text-muted-foreground uppercase">
                              {cat.type}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            deleteCatMutation.mutate(cat.id);
                            toast.success("Category deleted");
                          }}
                          className="p-1 rounded text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          title="Delete envelope"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>

                      {/* Spend Progress Bar */}
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-mono font-bold mb-1">
                          <span className={cn(isOver ? "text-rose-500" : "text-foreground")}>
                            ₹{Math.round(spent)} spent
                          </span>
                          <span className="text-muted-foreground">
                            / ₹{Math.round(budget)} cap
                          </span>
                        </div>
                        <div className="w-full h-2 bg-muted rounded-full overflow-hidden border border-border">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              isOver ? "bg-rose-500" : pct >= 80 ? "bg-amber-500" : "bg-[#03D26F]"
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Preset Envelope Packs */}
      {activeTab === "packs" && (
        <div className="space-y-3.5 animate-in fade-in duration-150">
          <div className="bg-card rounded-2xl p-4 sm:p-5 border border-border shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="size-4 text-amber-500" />
              <h3 className="font-heading font-black text-xs sm:text-sm uppercase tracking-wider text-foreground">
                Curated Budget Envelope Packs
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BUDGET_CATEGORY_TEMPLATE_PACKS.map((pack) => (
                <div
                  key={pack.id}
                  className="p-4 rounded-xl border border-border bg-muted/20 space-y-2 hover:border-foreground/30 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-1">
                    <h4 className="font-heading font-black text-xs sm:text-sm text-foreground">
                      {pack.name}
                    </h4>
                    <p className="text-[11px] text-muted-foreground">{pack.tagline}</p>
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      {pack.items.map((item) => (
                        <span
                          key={item.id}
                          className="px-1.5 py-0.5 rounded bg-muted text-foreground text-[10px] font-mono font-bold"
                        >
                          {item.title}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleApplyPack(pack)}
                    className="mt-2 w-full py-1.5 rounded-lg border-2 border-[#161514] bg-[#CEF431] text-[#161514] font-heading font-black text-xs shadow-[1.5px_1.5px_0px_0px_#161514] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer"
                  >
                    Install Envelope Pack
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </SubpageLayout>
  );
}

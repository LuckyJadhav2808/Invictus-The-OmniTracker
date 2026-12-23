"use client";

import { useState, useMemo, useEffect } from "react";
import Fuse from "fuse.js";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { type Category } from "@/types";
import { soundFX } from "@/components/shared/SoundFX";
import {
  useMerchantRules,
  useSaveMerchantRule,
  useDeleteMerchantRule,
} from "@/lib/queries/merchant-rules";
import { Search, Plus, Trash2, Tag, RefreshCw } from "lucide-react";
import { NeobrutalistSelect } from "@/components/shared/NeobrutalistSelect";

interface LearnedMerchantDictionaryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
}

export function LearnedMerchantDictionaryModal({
  open,
  onOpenChange,
  categories,
}: LearnedMerchantDictionaryModalProps) {
  const { data: rules = [] } = useMerchantRules();
  const saveMutation = useSaveMerchantRule();
  const deleteMutation = useDeleteMerchantRule();

  const [search, setSearch] = useState("");
  const [newMerchant, setNewMerchant] = useState("");
  const [newCategoryId, setNewCategoryId] = useState("");
  const [editingMerchant, setEditingMerchant] = useState<string | null>(null);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "expense" && !c.archived),
    [categories]
  );

  useEffect(() => {
    if (expenseCategories.length > 0 && !newCategoryId) {
      setNewCategoryId(expenseCategories[0].id);
    }
  }, [expenseCategories, newCategoryId]);

  const rulesFuse = useMemo(() => {
    return new Fuse(rules, {
      keys: [
        { name: "displayName", weight: 0.5 },
        { name: "merchantPattern", weight: 0.3 },
        { name: "categoryName", weight: 0.2 },
      ],
      threshold: 0.38,
      minMatchCharLength: 2,
    });
  }, [rules]);

  const filteredRules = useMemo(() => {
    const q = search.trim();
    if (!q) return rules;
    const fuseMatches = rulesFuse.search(q).map((res) => res.item);
    if (fuseMatches.length > 0) return fuseMatches;

    const lower = q.toLowerCase();
    return rules.filter(
      (r) =>
        r.displayName.toLowerCase().includes(lower) ||
        r.merchantPattern.toLowerCase().includes(lower) ||
        r.categoryName.toLowerCase().includes(lower)
    );
  }, [rules, search, rulesFuse]);

  const stats = useMemo(() => {
    const total = rules.length;
    const userLearned = rules.filter((r) => r.isUserDefined).length;
    const totalHits = rules.reduce((acc, r) => acc + (r.matchCount || 0), 0);
    return { total, userLearned, totalHits };
  }, [rules]);

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMerchant.trim() || !newCategoryId) return;

    const matchedCat = expenseCategories.find((c) => c.id === newCategoryId);
    soundFX.playPop();
    soundFX.vibrate(15);

    await saveMutation.mutateAsync({
      merchant: newMerchant.trim(),
      categoryId: newCategoryId,
      categoryName: matchedCat?.name || "Expense",
      displayName: newMerchant.trim(),
    });
    setNewMerchant("");
  };

  const handleCategoryChange = async (merchantPattern: string, catId: string) => {
    const matchedCat = expenseCategories.find((c) => c.id === catId);
    if (!matchedCat) return;

    soundFX.playPop();
    soundFX.vibrate(15);

    await saveMutation.mutateAsync({
      merchant: merchantPattern,
      categoryId: catId,
      categoryName: matchedCat.name,
    });
    setEditingMerchant(null);
  };

  const handleDeleteRule = async (pattern: string) => {
    soundFX.playPop();
    soundFX.vibrate(15);
    await deleteMutation.mutateAsync(pattern);
  };

  return (
    <ResponsiveFormContainer
      open={open}
      onOpenChange={onOpenChange}
      title="Merchant auto-rules"
      description="Categorize once — matched automatically from then on."
    >
      <div className="flex flex-col h-[68vh] sm:h-[580px] max-h-[80vh] gap-4 pt-1">
        {/* Compact Pastel Stats + Add Form */}
        <div className="shrink-0 rounded-[22px] bg-[#FAF7F2] dark:bg-[#24211E] p-3.5 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-white text-[#1B1917] font-mono text-[11px] font-semibold tabular-nums">
              {stats.total} rules
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--pastel-mint)] text-[#1B1917] font-mono text-[11px] font-semibold tabular-nums">
              {stats.userLearned} learned
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--pastel-sky)] text-[#1B1917] font-mono text-[11px] font-semibold tabular-nums">
              {stats.totalHits} hits
            </span>
          </div>

          <form onSubmit={handleAddRule} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              type="text"
              aria-label="Merchant name or keyword"
              placeholder="Merchant (e.g. Blue Tokai)"
              value={newMerchant}
              onChange={(e) => setNewMerchant(e.target.value)}
              className="flex-1 min-w-[150px] h-10 px-4 text-[13.5px] bg-white dark:bg-[#1C1A18] rounded-full text-[#1B1917] dark:text-[#FAF7F2] outline-none"
            />
            <div className="w-40">
              <NeobrutalistSelect
                size="sm"
                value={newCategoryId}
                onChange={setNewCategoryId}
                options={expenseCategories.map((c) => ({
                  value: c.id,
                  label: c.name,
                  icon: c.icon,
                }))}
                placeholder="Category"
              />
            </div>
            <button
              type="submit"
              disabled={!newMerchant.trim() || saveMutation.isPending}
              className="h-10 px-4 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[12.5px] font-semibold inline-flex items-center gap-1 active:scale-95 transition-all disabled:opacity-40 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>

        {/* Search Pill */}
        <div className="shrink-0 relative">
          <Search className="size-4 text-[#8E877E] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search learned merchant rules"
            placeholder="Search merchants or categories…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-11 pr-4 text-[13.5px] bg-[#FAF7F2] dark:bg-[#24211E] rounded-full text-[#1B1917] dark:text-[#FAF7F2] outline-none"
          />
        </div>

        {/* Scrollable Rules List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {filteredRules.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-[#6F6A62]">
              <Tag className="size-7 mb-2 stroke-[1.6]" />
              <p className="text-[14px] font-semibold text-[#1B1917]">No rules found</p>
              <p className="text-[12px] mt-0.5">Add a rule above to auto-categorize entries.</p>
            </div>
          ) : (
            filteredRules.map((rule) => {
              const isEditing = editingMerchant === rule.merchantPattern;

              return (
                <div
                  key={rule.merchantPattern}
                  className="px-3.5 py-3 rounded-[20px] bg-[#FAF7F2] dark:bg-[#24211E] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="size-9 rounded-full bg-white text-[#1B1917] flex items-center justify-center font-heading text-[16px] shrink-0">
                      {rule.displayName.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[14px] font-semibold truncate text-[#1B1917] dark:text-[#FAF7F2]">
                          {rule.displayName}
                        </span>
                        {rule.isUserDefined && (
                          <span className="px-2 py-0.5 rounded-full bg-[var(--pastel-mint)] text-[#1B1917] text-[10.5px] font-semibold">
                            Learned
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] font-mono text-[#6F6A62] truncate">
                        {rule.merchantPattern}
                        {rule.matchCount > 0 ? ` · ${rule.matchCount} hits` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                    {isEditing ? (
                      <>
                        <div className="w-36">
                          <NeobrutalistSelect
                            size="sm"
                            value={rule.categoryId}
                            onChange={(val) => handleCategoryChange(rule.merchantPattern, val)}
                            options={expenseCategories.map((c) => ({
                              value: c.id,
                              label: c.name,
                              icon: c.icon,
                            }))}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingMerchant(null)}
                          className="h-8 px-3 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[11.5px] font-semibold cursor-pointer"
                        >
                          Done
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingMerchant(rule.merchantPattern)}
                        className="h-8 px-3 rounded-full bg-white text-[#1B1917] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#EFECE6] transition-colors cursor-pointer"
                      >
                        <span>{rule.categoryName}</span>
                        <RefreshCw className="size-3 text-[#6F6A62]" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteRule(rule.merchantPattern)}
                      aria-label={`Delete rule ${rule.displayName}`}
                      className="size-8 rounded-full hover:bg-[#FDECEC] text-[#8E877E] hover:text-[#B42318] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </ResponsiveFormContainer>
  );
}

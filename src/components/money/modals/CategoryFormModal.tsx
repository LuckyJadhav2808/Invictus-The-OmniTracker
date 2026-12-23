"use client";

import React, { useState, useEffect } from "react";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { type Category } from "@/types";
import { cn } from "@/lib/utils";
import { soundFX } from "@/components/shared/SoundFX";
import { Trash2 } from "lucide-react";
import { CategoryIcon } from "@/components/money/MoneyQuickActionsAndCards";

interface CategoryFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: Category | null;
  currencySymbol: string;
  onSave: (payload: {
    id?: string;
    name: string;
    type: "expense" | "income";
    color: string;
    icon: string;
    monthlyBudget: number;
  }) => Promise<unknown>;
  onDelete?: (id: string) => Promise<unknown>;
}

const PRESET_ICONS = [
  "Wallet",
  "Briefcase",
  "Coffee",
  "Home",
  "Compass",
  "DollarSign",
  "Smile",
  "ShoppingBag",
  "Utensils",
  "Zap",
  "BookOpen",
  "HeartPulse",
  "Tag",
  "PiggyBank",
  "Smartphone",
  "CreditCard",
  "Dumbbell",
  "Gamepad",
  "Laptop",
  "Sparkles",
  "GraduationCap",
  "Music",
  "Shield",
  "Car",
];

const PRESET_COLORS = [
  { label: "Mint", value: "emerald", bg: "bg-[var(--pastel-mint)]" },
  { label: "Gold", value: "amber", bg: "bg-[var(--pastel-gold)]" },
  { label: "Coral", value: "coral", bg: "bg-[var(--pastel-coral)]" },
  { label: "Sky", value: "sky", bg: "bg-[var(--pastel-sky)]" },
  { label: "Lavender", value: "indigo", bg: "bg-[var(--pastel-lavender)]" },
  { label: "Rose", value: "pink", bg: "bg-[var(--pastel-rose)]" },
  { label: "Butter", value: "lime", bg: "bg-[var(--pastel-butter)]" },
  { label: "Stone", value: "slate", bg: "bg-[#D6D1C7]" },
];

export function CategoryFormModal({
  open,
  onOpenChange,
  initialData,
  currencySymbol,
  onSave,
  onDelete,
}: CategoryFormModalProps) {
  const isEditing = Boolean(initialData?.id);

  const [name, setName] = useState("");
  const [type, setType] = useState<"expense" | "income">("expense");
  const [icon, setIcon] = useState("Wallet");
  const [color, setColor] = useState("emerald");
  const [monthlyBudget, setMonthlyBudget] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialData) {
        setName(initialData.name || "");
        setType(initialData.type || "expense");
        setIcon(initialData.icon || "Wallet");
        setColor(initialData.color || "emerald");
        setMonthlyBudget(String(initialData.monthlyBudget || ""));
      } else {
        setName("");
        setType("expense");
        setIcon("Tag");
        setColor("emerald");
        setMonthlyBudget("");
      }
    }
  }, [open, initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      const savePromise = onSave({
        id: initialData?.id,
        name: name.trim(),
        type,
        icon,
        color,
        monthlyBudget: parseFloat(monthlyBudget) || 0,
      });
      soundFX.playPop();
      onOpenChange(false);
      await savePromise;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!initialData?.id || !onDelete) return;
    setIsDeleting(true);
    try {
      await onDelete(initialData.id);
      onOpenChange(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <ResponsiveFormContainer
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit Category" : "New Category"}
      description={
        isEditing
          ? "Update category envelope and monthly cap"
          : "Create a customized budget envelope"
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        {/* Category Type */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#EFECE6] dark:bg-[#262422]">
          {(["expense", "income"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setType(t);
              }}
              className={cn(
                "py-2 rounded-full text-[12.5px] font-semibold transition-colors cursor-pointer",
                type === t
                  ? "bg-white dark:bg-[#1B1A18] text-[#1B1917] dark:text-[#F4EFE6]"
                  : "text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6]"
              )}
            >
              {t === "expense" ? "Expense" : "Income"}
            </button>
          ))}
        </div>

        {/* Category Name */}
        <label className="block space-y-1.5">
          <span className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2] px-1">
            Category name
          </span>
          <input
            id="cat-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Groceries, Rent, Coffee..."
            required
            className="w-full h-11 px-4 rounded-[16px] bg-[#FAF7F2] dark:bg-[#262422] text-[14.5px] text-[#1B1917] dark:text-[#F4EFE6] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917] dark:focus:ring-[var(--pastel-mint)]"
          />
        </label>

        {/* Monthly Budget Cap */}
        {type === "expense" && (
          <label className="block space-y-1.5">
            <span className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2] px-1">
              Monthly cap ({currencySymbol})
            </span>
            <input
              id="cat-budget"
              type="number"
              step="any"
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
              placeholder="0 (no limit)"
              className="w-full h-11 px-4 rounded-[16px] bg-[#FAF7F2] dark:bg-[#262422] text-[14.5px] font-mono text-[#1B1917] dark:text-[#F4EFE6] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917] dark:focus:ring-[var(--pastel-mint)]"
            />
          </label>
        )}

        {/* Icon Picker Grid */}
        <div className="space-y-1.5">
          <span className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2] px-1 block">
            Icon
          </span>
          <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 bg-[#FAF7F2] dark:bg-[#262422] p-2.5 rounded-[18px]">
            {PRESET_ICONS.map((presetIcon) => (
              <button
                key={presetIcon}
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setIcon(presetIcon);
                }}
                className={cn(
                  "h-9 rounded-[12px] flex items-center justify-center transition-all cursor-pointer active:scale-95",
                  icon === presetIcon
                    ? "bg-[var(--pastel-mint)] text-[#141210]"
                    : "bg-white dark:bg-[#1B1A18] text-[#1B1917] dark:text-[#F4EFE6] hover:bg-[#EFECE6] dark:hover:bg-white/10"
                )}
                title={presetIcon}
              >
                <CategoryIcon name={presetIcon} className="size-4" />
              </button>
            ))}
          </div>
        </div>

        {/* Color Palette Picker */}
        <div className="space-y-1.5">
          <span className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2] px-1 block">
            Color
          </span>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-1">
            {PRESET_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setColor(c.value);
                }}
                className={cn(
                  "size-7 rounded-full shrink-0 transition-transform cursor-pointer",
                  c.bg,
                  color === c.value &&
                    "scale-110 ring-2 ring-[#1B1917] dark:ring-[#F4EFE6] ring-offset-2 ring-offset-white dark:ring-offset-[#1B1A18]"
                )}
                title={c.label}
              />
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-2">
          {isEditing && onDelete && (
            <button
              type="button"
              disabled={isDeleting}
              onClick={handleDelete}
              className="size-12 rounded-full bg-[var(--pastel-coral)]/25 dark:bg-[var(--pastel-coral)]/15 text-[#9B2C2C] dark:text-[#F2A79A] flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
              title="Delete Category"
              aria-label="Delete Category"
            >
              <Trash2 className="size-4.5" />
            </button>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 h-12 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[14px] active:scale-[0.98] cursor-pointer transition-transform disabled:opacity-50"
          >
            {isSubmitting
              ? "Saving…"
              : isEditing
              ? "Save Envelope"
              : "Create Envelope"}
          </button>
        </div>
      </form>
    </ResponsiveFormContainer>
  );
}

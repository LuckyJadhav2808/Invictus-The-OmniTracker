"use client";

import { X } from "lucide-react";
import { type Category, type Habit } from "@/types";
import { type ThoughtPriority } from "@/lib/utils/scratchpad-nlp";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { RetroStickyScratchpad } from "./RetroStickyScratchpad";

export interface RetroStickyScratchpadDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories?: Category[];
  habits?: Habit[];
  onConvertToTask?: (task: {
    title: string;
    priority?: ThoughtPriority;
    date?: string;
    category?: string;
    categoryId?: string;
  }) => void;
  onConvertToExpense?: (expense: {
    amount: number;
    note: string;
    categoryId?: string;
    date?: string;
  }) => void;
  onConvertToHabit?: (habit: {
    habitId?: string;
    title: string;
    action?: "complete" | "progress";
    value?: number;
    unit?: string;
    date?: string;
  }) => void;
  onBatchConvert?: (
    tasks: Array<{
      title: string;
      priority: ThoughtPriority;
      date?: string;
      category?: string;
      categoryId?: string;
    }>,
    expenses: Array<{
      amount: number;
      note: string;
      categoryId?: string;
      date?: string;
    }>,
    habits?: Array<{
      habitId?: string;
      title: string;
      action?: "complete" | "progress";
      value?: number;
      unit?: string;
      date?: string;
    }>
  ) => void;
}

export function RetroStickyScratchpadDrawer({
  open,
  onOpenChange,
  categories = [],
  habits = [],
  onConvertToTask,
  onConvertToExpense,
  onConvertToHabit,
  onBatchConvert,
}: RetroStickyScratchpadDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="bg-[#FAF7F2] dark:bg-[#171513] border-l-0 shadow-[0_20px_60px_rgba(27,25,23,0.16)] w-full sm:max-w-md md:max-w-[440px] p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] flex flex-col justify-start text-[#1B1917] dark:text-[#FAF7F2] gap-7 overflow-y-auto"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Desk Notes</SheetTitle>
        </SheetHeader>

        {/* Clean Minimal Header */}
        <div className="flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-heading text-[32px] leading-none tracking-[-0.02em] text-[#1B1917] dark:text-[#FAF7F2]">
              Desk Notes
            </h2>
            <p className="text-[12.5px] font-mono text-[#6F6A62] dark:text-[#A39D94] mt-1.5">
              Jot in plain English · ⌘J
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="size-10 rounded-full bg-white dark:bg-[#24211E] flex items-center justify-center text-[#1B1917] dark:text-[#FAF7F2] shadow-[0_2px_8px_rgba(27,25,23,0.06)] hover:opacity-90 active:scale-95 transition-all cursor-pointer shrink-0"
            aria-label="Close desk notes"
          >
            <X className="size-4.5 stroke-[2.2]" />
          </button>
        </div>

        {/* Sticky Note */}
        <RetroStickyScratchpad
          categories={categories}
          habits={habits}
          onConvertToTask={onConvertToTask}
          onConvertToExpense={onConvertToExpense}
          onConvertToHabit={onConvertToHabit}
          onBatchConvert={onBatchConvert}
        />
      </SheetContent>
    </Sheet>
  );
}

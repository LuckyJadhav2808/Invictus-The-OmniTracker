"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import {
  Trash2,
  Wallet,
  CheckSquare,
  Sparkles,
  Zap,
  Target,
} from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  parseScratchpad,
  parseThoughtLine,
  markLineAsConverted,
  clearConvertedLines,
  type ParsedThought,
  type ThoughtPriority,
} from "@/lib/utils/scratchpad-nlp";
import { type Category, type Habit } from "@/types";

export interface RetroStickyScratchpadProps {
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
  className?: string;
}

const STORAGE_KEY = "invictus_sticky_scratchpad";

const QUICK_EXAMPLES = [
  "Drank 500ml water",
  "Coffee 120",
  "Finish assignment tomorrow p1",
  "Read 20 pages",
  "Metro 40",
];

export function RetroStickyScratchpad({
  categories = [],
  habits = [],
  onConvertToTask,
  onConvertToExpense,
  onConvertToHabit,
  onBatchConvert,
  className,
}: RetroStickyScratchpadProps) {
  const [content, setContent] = useState<string>("");
  const [isSaved, setIsSaved] = useState(true);
  const [cursorIndex, setCursorIndex] = useState<number>(0);
  const [showExamples, setShowExamples] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) setContent(saved);
      } catch {}
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    setCursorIndex(e.target.selectionStart || 0);
    setIsSaved(false);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(STORAGE_KEY, val);
          setIsSaved(true);
        } catch {}
      }
    }, 300);
  };

  const handleSelect = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    setCursorIndex(e.currentTarget.selectionStart || 0);
  };

  const analysis = useMemo(() => {
    return parseScratchpad(content, categories, habits);
  }, [content, categories, habits]);

  const activeLineIndex = useMemo(() => {
    if (!content) return 0;
    return content.slice(0, cursorIndex).split("\n").length - 1;
  }, [content, cursorIndex]);

  const rawLines = useMemo(() => content.split("\n"), [content]);
  const activeRawLine = rawLines[activeLineIndex] || rawLines[0] || "";

  const activeLineParsed: ParsedThought = useMemo(() => {
    return parseThoughtLine(activeRawLine, categories, habits);
  }, [activeRawLine, categories, habits]);

  const firstUnconvertedIndex = useMemo(() => {
    return rawLines.findIndex((line) => {
      const trimmed = line.trim();
      return (
        trimmed.length > 0 &&
        !/^~.*~/.test(trimmed) &&
        !/\(converted/i.test(trimmed)
      );
    });
  }, [rawLines]);

  const targetLineIndex =
    activeRawLine.trim() && !activeLineParsed.isConverted
      ? activeLineIndex
      : firstUnconvertedIndex !== -1
      ? firstUnconvertedIndex
      : 0;

  const targetParsed: ParsedThought = useMemo(() => {
    return parseThoughtLine(rawLines[targetLineIndex] || "", categories, habits);
  }, [rawLines, targetLineIndex, categories, habits]);

  const persistUpdate = (updated: string) => {
    setContent(updated);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, updated);
        setIsSaved(true);
      } catch {}
    }
  };

  const handleCreateTaskFromNote = () => {
    if (!targetParsed.cleanTitle || targetParsed.isConverted) {
      toast.error("Write a quick thought first to convert to a task");
      return;
    }

    soundFX.playPop();
    soundFX.vibrate(20);

    onConvertToTask?.({
      title: targetParsed.cleanTitle,
      priority: targetParsed.priority || "p2",
      date: targetParsed.dueDate,
      category: targetParsed.categoryName,
      categoryId: targetParsed.categoryId,
    });

    persistUpdate(markLineAsConverted(content, targetLineIndex));
    toast.success(`Added task: "${targetParsed.cleanTitle}"`);
  };

  const handleCreateExpenseFromNote = () => {
    const amount = targetParsed.amount || 0;
    if (amount <= 0 && !targetParsed.cleanTitle) {
      toast.error("Write an expense amount first (e.g. 'Coffee 120')");
      return;
    }

    soundFX.playCashRegister();
    soundFX.vibrate(25);

    onConvertToExpense?.({
      amount,
      note: targetParsed.cleanTitle || "Quick Expense",
      categoryId: targetParsed.categoryId,
      date: targetParsed.dueDate,
    });

    persistUpdate(markLineAsConverted(content, targetLineIndex));
    toast.success(
      `Logged ${amount > 0 ? `₹${amount} for ` : ""}"${targetParsed.cleanTitle}"`
    );
  };

  const handleCreateHabitFromNote = () => {
    if (!targetParsed.cleanTitle && !targetParsed.habitName) {
      toast.error("Write a habit first (e.g. 'Drank 500ml water')");
      return;
    }

    soundFX.playCompleteChime();
    soundFX.vibrate(25);

    onConvertToHabit?.({
      habitId: targetParsed.habitId,
      title: targetParsed.habitName || targetParsed.cleanTitle,
      action: "complete",
      value: targetParsed.habitValue,
      unit: targetParsed.habitUnit,
      date: targetParsed.dueDate,
    });

    persistUpdate(markLineAsConverted(content, targetLineIndex));
    toast.success(`Logged habit: "${targetParsed.habitName || targetParsed.cleanTitle}"`);
  };

  const handleBatchConvertAll = () => {
    const eligibleLines = analysis.lines.filter(
      (l) => !l.isConverted && (l.cleanTitle || (l.amount && l.amount > 0) || l.habitName)
    );

    if (eligibleLines.length === 0) {
      toast.info("Nothing left to convert.");
      return;
    }

    const batchTasks: Array<{
      title: string;
      priority: ThoughtPriority;
      date?: string;
      category?: string;
      categoryId?: string;
    }> = [];
    const batchExpenses: Array<{
      amount: number;
      note: string;
      categoryId?: string;
      date?: string;
    }> = [];
    const batchHabits: Array<{
      habitId?: string;
      title: string;
      action?: "complete" | "progress";
      value?: number;
      unit?: string;
      date?: string;
    }> = [];

    eligibleLines.forEach((item) => {
      if (item.type === "expense" && item.amount && item.amount > 0) {
        batchExpenses.push({
          amount: item.amount,
          note: item.cleanTitle,
          categoryId: item.categoryId,
          date: item.dueDate,
        });
      } else if (item.type === "habit") {
        batchHabits.push({
          habitId: item.habitId,
          title: item.habitName || item.cleanTitle,
          action: "complete",
          value: item.habitValue,
          unit: item.habitUnit,
          date: item.dueDate,
        });
      } else {
        batchTasks.push({
          title: item.cleanTitle,
          priority: item.priority || "p2",
          date: item.dueDate,
          category: item.categoryName,
          categoryId: item.categoryId,
        });
      }
    });

    soundFX.playCashRegister();
    soundFX.vibrate([20, 40, 60]);

    if (onBatchConvert) {
      onBatchConvert(batchTasks, batchExpenses, batchHabits);
    } else {
      batchTasks.forEach((t) => onConvertToTask?.(t));
      batchExpenses.forEach((e) => onConvertToExpense?.(e));
      batchHabits.forEach((h) => onConvertToHabit?.(h));
    }

    let updated = content;
    rawLines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed && !/^~.*~/.test(trimmed) && !/\(converted/i.test(trimmed)) {
        updated = markLineAsConverted(updated, idx);
      }
    });

    persistUpdate(updated);
    const total = batchTasks.length + batchExpenses.length + batchHabits.length;
    toast.success(`Converted ${total} notes`, {
      description: `${batchTasks.length} tasks · ${batchHabits.length} habits · ${batchExpenses.length} expenses`,
    });
  };

  const handleClearConverted = () => {
    soundFX.playPop();
    const cleaned = clearConvertedLines(content);
    persistUpdate(cleaned);
    toast.info("Cleared done lines");
  };

  const handleClearAll = () => {
    soundFX.playPop();
    setContent("");
    setIsSaved(true);
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
    }
    toast.info("Desk notes cleared");
  };

  const handleInsertExample = (example: string) => {
    soundFX.playPop();
    const next = content.trim() ? `${content.trim()}\n${example}` : example;
    persistUpdate(next);
    textareaRef.current?.focus();
  };

  const eligibleItemCount = analysis.taskCount + analysis.expenseCount + analysis.habitCount;
  const hasDetectedTokens =
    !targetParsed.isConverted &&
    (targetParsed.amount !== undefined ||
      targetParsed.categoryName !== undefined ||
      targetParsed.dueDateLabel !== undefined ||
      targetParsed.priority !== undefined ||
      targetParsed.type === "habit" ||
      targetParsed.habitName !== undefined);

  return (
    <div
      className={cn(
        "relative rounded-[28px] bg-[#FFF7D6] dark:bg-[#2A2618] px-5 pt-6 pb-4",
        "shadow-[0_14px_36px_rgba(27,25,23,0.08)]",
        "sm:-rotate-[0.4deg] focus-within:rotate-0 hover:rotate-0 transition-transform duration-200",
        "flex flex-col justify-between gap-4 min-h-[380px] select-text",
        className
      )}
    >
      {/* Clean Translucent Masking Tape Strip */}
      <div
        aria-hidden="true"
        className="absolute -top-3 left-1/2 -translate-x-1/2 w-24 h-6 bg-white/75 dark:bg-white/20 backdrop-blur-xs -rotate-2 rounded-[4px] shadow-[0_2px_6px_rgba(27,25,23,0.06)] pointer-events-none"
      />

      {/* Quiet Top Status Strip */}
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#1B1917]/50 dark:text-[#FAF7F2]/55">
        <span className="inline-flex items-center gap-1.5">
          <span
            className={cn(
              "size-1.5 rounded-full transition-colors",
              isSaved ? "bg-[#4E9F69]" : "bg-[#E6BA62]"
            )}
          />
          {isSaved ? "Auto-saved" : "Saving…"}
        </span>

        <div className="flex items-center gap-2">
          {analysis.convertedCount > 0 && (
            <button
              type="button"
              onClick={handleClearConverted}
              className="hover:text-[#1B1917] dark:hover:text-[#FAF7F2] underline underline-offset-2 transition-colors cursor-pointer"
            >
              Clear done ({analysis.convertedCount})
            </button>
          )}
          {content && (
            <button
              type="button"
              onClick={handleClearAll}
              className="size-7 rounded-full hover:bg-[#1B1917]/8 dark:hover:bg-white/10 flex items-center justify-center text-[#1B1917]/45 dark:text-[#FAF7F2]/50 hover:text-[#B83B3B] transition-colors cursor-pointer"
              title="Clear all notes"
              aria-label="Clear all notes"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Ruled Handwritten Writing Area */}
      <textarea
        ref={textareaRef}
        aria-label="Desk scratchpad notes"
        value={content}
        onChange={handleChange}
        onSelect={handleSelect}
        placeholder={"Coffee 120\nDrank 500ml water\nFinish report tomorrow p1"}
        className={cn(
          "flex-1 w-full min-h-[210px] bg-transparent resize-none outline-none focus-visible:ring-0",
          "font-hand text-[24px] text-[#1B1917] dark:text-[#FAF7F2]",
          "placeholder:text-[#1B1917]/28 dark:placeholder:text-[#FAF7F2]/28"
        )}
        style={{
          backgroundImage:
            "repeating-linear-gradient(transparent, transparent 33px, rgba(27, 25, 23, 0.08) 34px)",
          backgroundAttachment: "local",
          lineHeight: "34px",
        }}
      />

      {/* Minimal Bottom Dock */}
      <div className="flex flex-col gap-2.5 pt-2 border-t border-[#1B1917]/8 dark:border-white/10">
        {/* Inline Detected Chips (only appears when tokens are recognized) */}
        {hasDetectedTokens && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {(targetParsed.type === "habit" || targetParsed.habitName) && (
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--pastel-mint)] text-[#1B1917] text-[11.5px] font-semibold">
                {targetParsed.habitName || targetParsed.cleanTitle}
                {targetParsed.habitValue
                  ? ` +${targetParsed.habitValue}${targetParsed.habitUnit || ""}`
                  : ""}
              </span>
            )}
            {targetParsed.amount !== undefined && (
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--pastel-gold)] text-[#1B1917] text-[11.5px] font-mono font-semibold tabular-nums">
                ₹{targetParsed.amount}
              </span>
            )}
            {targetParsed.categoryName && (
              <span className="px-2.5 py-0.5 rounded-full bg-white/80 text-[#1B1917] text-[11.5px] font-medium">
                {targetParsed.categoryName}
              </span>
            )}
            {targetParsed.dueDateLabel && (
              <span className="px-2.5 py-0.5 rounded-full bg-white/80 text-[#1B1917] text-[11.5px] font-medium">
                {targetParsed.dueDateLabel}
              </span>
            )}
            {targetParsed.priority && (
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-[#1B1917] text-[11.5px] font-mono font-semibold",
                  targetParsed.priority === "p1"
                    ? "bg-[var(--pastel-coral)]"
                    : targetParsed.priority === "p2"
                    ? "bg-white/80"
                    : "bg-[var(--pastel-sky)]"
                )}
              >
                {targetParsed.priority.toUpperCase()}
              </span>
            )}
          </div>
        )}

        {/* Primary Action + Optional Batch + Subtle Manual Switch */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {targetParsed.type === "habit" ? (
              <button
                type="button"
                onClick={handleCreateHabitFromNote}
                className="h-9 px-4 rounded-full bg-[var(--pastel-mint)] hover:opacity-90 text-[#1B1917] text-[12.5px] font-semibold active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Target className="size-3.5" />
                <span>Log habit</span>
              </button>
            ) : targetParsed.type === "expense" ? (
              <button
                type="button"
                onClick={handleCreateExpenseFromNote}
                className="h-9 px-4 rounded-full bg-[var(--pastel-gold)] hover:opacity-90 text-[#1B1917] text-[12.5px] font-semibold active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Wallet className="size-3.5" />
                <span>To expense</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCreateTaskFromNote}
                className="h-9 px-4 rounded-full bg-[#1B1917] dark:bg-[#FAF7F2] hover:opacity-90 text-[#FAF7F2] dark:text-[#1B1917] text-[12.5px] font-semibold active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckSquare className="size-3.5" />
                <span>To task</span>
              </button>
            )}

            {eligibleItemCount > 1 && (
              <button
                type="button"
                onClick={handleBatchConvertAll}
                className="h-9 px-3.5 rounded-full bg-[var(--pastel-lavender)] hover:opacity-90 text-[#1B1917] text-[12.5px] font-semibold active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Zap className="size-3.5" />
                <span>
                  All <span className="font-mono tabular-nums">({eligibleItemCount})</span>
                </span>
              </button>
            )}
          </div>

          {/* Quiet Manual Type Overrides */}
          <div className="flex items-center gap-1">
            {targetParsed.type !== "task" && (
              <button
                type="button"
                onClick={handleCreateTaskFromNote}
                title="Save line as task"
                className="h-8 px-2.5 rounded-full bg-white/70 dark:bg-white/10 hover:bg-white text-[#1B1917]/75 dark:text-[#FAF7F2]/80 text-[11.5px] font-medium active:scale-95 transition-all cursor-pointer"
              >
                Task
              </button>
            )}
            {targetParsed.type !== "habit" && (
              <button
                type="button"
                onClick={handleCreateHabitFromNote}
                title="Log line as habit"
                className="h-8 px-2.5 rounded-full bg-white/70 dark:bg-white/10 hover:bg-white text-[#1B1917]/75 dark:text-[#FAF7F2]/80 text-[11.5px] font-medium active:scale-95 transition-all cursor-pointer"
              >
                Habit
              </button>
            )}
            {targetParsed.type !== "expense" && (
              <button
                type="button"
                onClick={handleCreateExpenseFromNote}
                title="Log line as expense"
                className="h-8 px-2.5 rounded-full bg-white/70 dark:bg-white/10 hover:bg-white text-[#1B1917]/75 dark:text-[#FAF7F2]/80 text-[11.5px] font-medium active:scale-95 transition-all cursor-pointer"
              >
                Expense
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowExamples((prev) => !prev)}
              title="Toggle quick examples"
              aria-label="Toggle quick examples"
              className={cn(
                "size-8 rounded-full flex items-center justify-center transition-all cursor-pointer",
                showExamples
                  ? "bg-[#1B1917] text-[#FAF7F2]"
                  : "bg-white/70 dark:bg-white/10 text-[#1B1917]/65 dark:text-[#FAF7F2]/70 hover:bg-white"
              )}
            >
              <Sparkles className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Expandable Quick Examples */}
        {showExamples && (
          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            {QUICK_EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => handleInsertExample(ex)}
                className="px-3 py-1 rounded-full bg-white/85 dark:bg-white/10 hover:bg-white text-[#1B1917] dark:text-[#FAF7F2] text-[11.5px] font-medium active:scale-95 transition-all cursor-pointer"
              >
                + {ex}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

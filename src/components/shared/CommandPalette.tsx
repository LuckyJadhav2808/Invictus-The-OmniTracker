"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Fuse from "fuse.js";
import {
  Search,
  Home,
  Target,
  CheckSquare,
  Wallet,
  BarChart3,
  User,
  Settings,
  Plus,
  Droplets,
  Moon,
  Sun,
  Dumbbell,
  Utensils,
  ArrowRight,
  Command,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useTasks, useCreateTask } from "@/lib/queries/tasks";
import { useHabits, useAddHabit } from "@/lib/queries/goals";
import { useTransactions, useAddTransaction, useCategories } from "@/lib/queries/money";
import { parseMultiSmartIntent, type ParsedSmartIntent } from "@/lib/nlp/smart-intent-parser";
import { detectCategoryFromNote } from "@/lib/utils/merchant-categorizer";
import { format } from "date-fns";
import { toast } from "sonner";
import { useTheme } from "@/lib/hooks/useTheme";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

export interface CommandEntry {
  id: string;
  group: "Actions" | "Navigate" | "Tasks" | "Habits" | "Transactions";
  title: string;
  subtitle?: string;
  keywords?: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

export function CommandPalette({ initialOpen = false }: { initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const { data: tasks = [] } = useTasks();
  const { data: habits = [] } = useHabits();
  const { data: transactions = [] } = useTransactions();
  const { data: categories = [] } = useCategories();
  const addTransactionMutation = useAddTransaction();
  const createTaskMutation = useCreateTask();
  const addHabitMutation = useAddHabit();
  const [isCommittingIntents, setIsCommittingIntents] = useState(false);

  // Global Cmd+K / Ctrl+K & custom event listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        soundFX.playPop();
        setOpen((prev) => !prev);
      }
    };
    const handleCustomOpen = () => {
      soundFX.playPop();
      setOpen(true);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("invictus:open-command-palette", handleCustomOpen);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("invictus:open-command-palette", handleCustomOpen);
    };
  }, []);

  // Reset search & selection when opened
  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const closeAndRun = useCallback((fn: () => void) => {
    soundFX.playPop();
    setOpen(false);
    fn();
  }, []);

  const entries: CommandEntry[] = useMemo(() => {
    const staticActions: CommandEntry[] = [
      {
        id: "act-expense",
        group: "Actions",
        title: "Log Quick Expense",
        subtitle: "Add expense or income entry",
        keywords: "money spend budget transaction",
        icon: Plus,
        onSelect: () => closeAndRun(() => router.push("/money?action=add_tx")),
      },
      {
        id: "act-task",
        group: "Actions",
        title: "New Task",
        subtitle: "Create a task in Tasks workspace",
        keywords: "todo checklist priority",
        icon: Plus,
        onSelect: () => closeAndRun(() => router.push("/tasks?action=new-task")),
      },
      {
        id: "act-habit",
        group: "Actions",
        title: "New Habit",
        subtitle: "Pick an atomic habit or custom routine",
        keywords: "streak routine goal",
        icon: Plus,
        onSelect: () => closeAndRun(() => router.push("/goals?action=new-habit")),
      },
      {
        id: "act-water",
        group: "Actions",
        title: "Log +250ml Water",
        subtitle: "Quick hydration log",
        keywords: "hydrate drink health",
        icon: Droplets,
        onSelect: () =>
          closeAndRun(() => {
            window.dispatchEvent(
              new CustomEvent("invictus:quick-log-water", { detail: { amount: 250 } })
            );
          }),
      },
      {
        id: "act-theme",
        group: "Actions",
        title: isDark ? "Switch to Light Mode" : "Switch to Dark Cockpit",
        subtitle: "Toggle app appearance",
        keywords: "dark light theme appearance",
        icon: isDark ? Sun : Moon,
        onSelect: () => closeAndRun(() => toggleTheme()),
      },
    ];

    const navRoutes: CommandEntry[] = [
      { id: "nav-today", group: "Navigate", title: "Today", subtitle: "Daily command & agenda", icon: Home, onSelect: () => closeAndRun(() => router.push("/today")) },
      { id: "nav-goals", group: "Navigate", title: "Habits & Routines", subtitle: "Streaks & daily check-ins", icon: Target, onSelect: () => closeAndRun(() => router.push("/goals")) },
      { id: "nav-tasks", group: "Navigate", title: "Tasks", subtitle: "Backlog, Kanban & Matrix", icon: CheckSquare, onSelect: () => closeAndRun(() => router.push("/tasks")) },
      { id: "nav-money", group: "Navigate", title: "Money", subtitle: "Safe-to-spend & ledger", icon: Wallet, onSelect: () => closeAndRun(() => router.push("/money")) },
      { id: "nav-gym", group: "Navigate", title: "Gym & Workouts", subtitle: "Routines & muscle telemetry", icon: Dumbbell, onSelect: () => closeAndRun(() => router.push("/goals/gym")) },
      { id: "nav-nutrition", group: "Navigate", title: "Nutrition & Meals", subtitle: "Macros & hydration", icon: Utensils, onSelect: () => closeAndRun(() => router.push("/goals/nutrition")) },
      { id: "nav-analytics", group: "Navigate", title: "Analytics", subtitle: "Habit & money trends", icon: BarChart3, onSelect: () => closeAndRun(() => router.push("/analytics")) },
      { id: "nav-profile", group: "Navigate", title: "Profile", subtitle: "Account & yearly matrix", icon: User, onSelect: () => closeAndRun(() => router.push("/profile")) },
      { id: "nav-settings", group: "Navigate", title: "Settings", subtitle: "Preferences & data vault", icon: Settings, onSelect: () => closeAndRun(() => router.push("/settings")) },
    ];

    const taskEntries: CommandEntry[] = tasks
      .filter((t) => t.status !== "completed")
      .slice(0, 8)
      .map((t) => ({
        id: `task-${t.id}`,
        group: "Tasks" as const,
        title: t.title,
        subtitle: `${(t.priority || "p2").toUpperCase()}${t.projectTag ? ` · #${t.projectTag}` : ""}`,
        icon: CheckSquare,
        onSelect: () => closeAndRun(() => router.push("/tasks")),
      }));

    const habitEntries: CommandEntry[] = habits
      .filter((h) => !h.archived)
      .slice(0, 8)
      .map((h) => ({
        id: `habit-${h.id}`,
        group: "Habits" as const,
        title: h.title,
        subtitle: h.reminderTime ? `Scheduled · ${h.reminderTime}` : "Daily habit",
        icon: Target,
        onSelect: () => closeAndRun(() => router.push("/goals")),
      }));

    const txEntries: CommandEntry[] = transactions.slice(0, 6).map((tx) => ({
      id: `tx-${tx.id}`,
      group: "Transactions" as const,
      title: tx.note || "Transaction",
      subtitle: `${tx.type === "income" ? "+" : "-"}${tx.amount} · ${tx.date}`,
      icon: Wallet,
      onSelect: () => closeAndRun(() => router.push("/money")),
    }));

    return [...staticActions, ...navRoutes, ...taskEntries, ...habitEntries, ...txEntries];
  }, [tasks, habits, transactions, isDark, toggleTheme, router, closeAndRun]);

  const fuse = useMemo(() => {
    return new Fuse(entries, {
      keys: ["title", "subtitle", "keywords", "group"],
      threshold: 0.35,
      ignoreLocation: true,
    });
  }, [entries]);

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return entries.slice(0, 14);
    return fuse.search(q).slice(0, 14).map((r) => r.item);
  }, [query, entries, fuse]);

  const detectedIntents: ParsedSmartIntent[] = useMemo(() => {
    const q = query.trim();
    if (q.length < 3) return [];
    const parsed = parseMultiSmartIntent(q);
    // Only surface live chips when there's a clear expense, time/schedule, or multi-intent signal
    const hasStrongSignal =
      parsed.length > 1 ||
      parsed.some(
        (i) =>
          i.domain === "MONEY_EXPENSE" ||
          i.domain === "HABIT_ROUTINE" ||
          Boolean(i.task?.dueDate || i.task?.dueTime)
      );
    return hasStrongSignal ? parsed : [];
  }, [query]);

  const handleCommitIntents = useCallback(async () => {
    if (detectedIntents.length === 0 || isCommittingIntents) return;
    setIsCommittingIntents(true);
    soundFX.play("celebrate");
    const todayStr = format(new Date(), "yyyy-MM-dd");
    const summaryParts: string[] = [];

    try {
      for (const intent of detectedIntents) {
        if (intent.domain === "MONEY_EXPENSE" && intent.expense) {
          const note = intent.expense.merchant || intent.expense.note || intent.rawText;
          const catMatch =
            detectCategoryFromNote(note, categories) ||
            categories.find(
              (c) =>
                c.type === "expense" &&
                intent.expense?.category &&
                c.name.toLowerCase().includes(intent.expense.category.toLowerCase())
            ) ||
            categories.find((c) => c.type === "expense") ||
            categories[0];

          const resolvedCategoryId =
            (catMatch && "categoryId" in catMatch ? catMatch.categoryId : catMatch?.id) || "cat-food";

          await addTransactionMutation.mutateAsync({
            amount: intent.expense.amount,
            type: "expense",
            categoryId: resolvedCategoryId,
            date: intent.expense.date || todayStr,
            note,
            paymentMethod: "UPI",
          } as any);
          summaryParts.push(`💸 ₹${intent.expense.amount} ${note}`);
        } else if (intent.domain === "HABIT_ROUTINE" && intent.habit) {
          await addHabitMutation.mutateAsync({
            title: intent.habit.title,
            category: "Discipline",
            frequency: intent.habit.frequency,
            reminderTime: intent.habit.reminderTime,
          } as any);
          summaryParts.push(`🔥 ${intent.habit.title}`);
        } else if (intent.task?.title) {
          await createTaskMutation.mutateAsync({
            title: intent.task.title,
            status: "todo",
            priority: intent.task.priority === "high" ? "p1" : intent.task.priority === "low" ? "p3" : "p2",
            dueDate: intent.task.dueDate || todayStr,
            dueTime: intent.task.dueTime,
            projectTag: "Personal",
          } as any);
          summaryParts.push(`✅ ${intent.task.title}${intent.task.dueTime ? ` (${intent.task.dueTime})` : ""}`);
        }
      }

      toast.success(`Logged ${summaryParts.length} action${summaryParts.length > 1 ? "s" : ""}`, {
        description: summaryParts.join("  •  "),
      });
      setQuery("");
      setOpen(false);
    } catch {
      toast.error("Could not commit one or more actions");
    } finally {
      setIsCommittingIntents(false);
    }
  }, [detectedIntents, isCommittingIntents, categories, addTransactionMutation, addHabitMutation, createTaskMutation]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && detectedIntents.length > 0) {
      e.preventDefault();
      handleCommitIntents();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      if (detectedIntents.length > 0 && results.length === 0) {
        e.preventDefault();
        handleCommitIntents();
      } else if (results[activeIndex]) {
        e.preventDefault();
        results[activeIndex].onSelect();
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-lg p-0 overflow-hidden gap-0"
      >
        <DialogTitle className="sr-only">Command Palette</DialogTitle>

        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
          <Search className="size-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Search pages, tasks, habits, or run an action..."
            aria-label="Command palette search"
            aria-activedescendant={results[activeIndex] ? `cmd-${results[activeIndex].id}` : undefined}
            className="flex-1 bg-transparent text-sm font-medium text-foreground placeholder:text-muted-foreground outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-secondary text-[11px] font-mono text-muted-foreground">
            ESC
          </kbd>
        </div>

        {/* Multi-Intent Raycast-style Live Preview Chips */}
        {detectedIntents.length > 0 && (
          <div className="px-3 py-2.5 border-b border-border bg-[#CEF431]/15 dark:bg-[#CEF431]/10 flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
              {detectedIntents.map((intent, idx) => {
                if (intent.domain === "MONEY_EXPENSE" && intent.expense) {
                  return (
                    <span
                      key={`intent-${idx}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-[#1C1A18] border border-[#161514] text-[11px] font-mono font-bold text-[#161514] dark:text-[#FAF8F5] shadow-[1.5px_1.5px_0px_0px_#161514]"
                    >
                      <span>💸 ₹{intent.expense.amount}</span>
                      <span className="text-[#047857] dark:text-[#03D26F]">{intent.expense.category || "Expense"}</span>
                      {intent.expense.merchant && (
                        <span className="text-muted-foreground truncate max-w-[110px]">· {intent.expense.merchant}</span>
                      )}
                    </span>
                  );
                }
                if (intent.domain === "HABIT_ROUTINE" && intent.habit) {
                  return (
                    <span
                      key={`intent-${idx}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-[#1C1A18] border border-[#161514] text-[11px] font-mono font-bold text-[#161514] dark:text-[#FAF8F5] shadow-[1.5px_1.5px_0px_0px_#161514]"
                    >
                      <span>🔥 {intent.habit.title}</span>
                      {intent.habit.reminderTime && (
                        <span className="text-muted-foreground">· {intent.habit.reminderTime}</span>
                      )}
                    </span>
                  );
                }
                return (
                  <span
                    key={`intent-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-[#1C1A18] border border-[#161514] text-[11px] font-mono font-bold text-[#161514] dark:text-[#FAF8F5] shadow-[1.5px_1.5px_0px_0px_#161514]"
                  >
                    <span>✅ {intent.task?.title || intent.rawText}</span>
                    {intent.task?.dueTime && (
                      <span className="text-purple-700 dark:text-purple-300">· {intent.task.dueTime}</span>
                    )}
                  </span>
                );
              })}
            </div>
            <button
              type="button"
              disabled={isCommittingIntents}
              onClick={handleCommitIntents}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-[#161514] text-[#CEF431] hover:opacity-90 border border-[#161514] text-[11px] font-heading font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#161514] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer disabled:opacity-50"
            >
              {isCommittingIntents ? "Saving..." : `Log ${detectedIntents.length > 1 ? `All (${detectedIntents.length})` : "1-Tap"}`}
            </button>
          </div>
        )}

        {/* Results List (Active-Only Highlight + 2-Line Row Cap) */}
        <div
          role="listbox"
          aria-label="Command results"
          className="max-h-[360px] overflow-y-auto p-2 space-y-1"
        >
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              No matching pages, items, or commands.
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  id={`cmd-${item.id}`}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onSelect}
                  className={cn(
                    "w-full text-left px-3 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-colors cursor-pointer",
                    isActive
                      ? "bg-[#CEF431]/14 dark:bg-[#CEF431]/10 border-[#161514]/35 dark:border-[#CEF431]/70"
                      : "bg-transparent border-transparent hover:bg-secondary/60"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={cn(
                        "size-8 rounded-lg flex items-center justify-center shrink-0",
                        isActive
                          ? "bg-[#161514] text-[#CEF431] dark:bg-[#CEF431] dark:text-[#161514]"
                          : "bg-secondary text-muted-foreground"
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-heading font-bold text-foreground truncate">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="text-xs text-muted-foreground truncate">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-mono text-muted-foreground">
                      {item.group}
                    </span>
                    {isActive && <ArrowRight className="size-3.5 text-foreground" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hint */}
        <div className="px-4 py-2 border-t border-border bg-secondary/40 flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Command className="size-3" />
            <span>K to toggle</span>
          </span>
          <span>↑↓ navigate · ↵ select</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

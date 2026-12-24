"use client";

import { useState, useMemo, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import {
  useTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
} from "@/lib/queries/tasks";
import type { TaskItem } from "@/types";
import {
  Plus,
  MoreHorizontal,
  Search,
  Check,
  CheckCheck,
  Zap,
  FolderKanban,
  ListChecks,
  Kanban,
  Grid2x2,
  Archive,
  ChevronRight,
  Target,
} from "lucide-react";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { HeaderProfileActions } from "@/components/shared/HeaderProfileActions";
import { StrobiCompanion, type StrobiState } from "@/components/mascot/StrobiCompanion";
import { soundFX } from "@/components/shared/SoundFX";
import { strobiToast, toast } from "@/lib/utils/toasts";
import { cn } from "@/lib/utils";
import { useIdlePrefetch } from "@/lib/hooks/useIdlePrefetch";

const PRIORITY_ORDER: Record<TaskItem["priority"], number> = {
  p1: 0,
  p2: 1,
  p3: 2,
  p4: 3,
};

function TasksLoadingSkeleton() {
  return (
    <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-2 lg:gap-3" aria-busy="true" aria-label="Loading tasks">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-[72px] rounded-[22px] bg-surface/75 px-4 flex items-center gap-3 animate-pulse"
        >
          <span className="size-6 rounded-full bg-surface-recessed shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-3/5 rounded-full bg-surface-recessed" />
            <div className="h-2.5 w-2/5 rounded-full bg-[#F5F2EC]" />
          </div>
          <span className="h-5 w-9 rounded-full bg-surface-recessed shrink-0" />
        </div>
      ))}
    </div>
  );
}

function TasksPageContent() {
  const router = useRouter();
  useIdlePrefetch([
    "/tasks/new",
    "/tasks/kanban",
    "/tasks/matrix",
    "/tasks/projects",
  ]);
  const searchParams = useSearchParams();
  const actionParam = searchParams.get("action");

  const { data: tasks = [], isLoading } = useTasks();
  const createTaskMutation = useCreateTask();
  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();

  const [isBoardsSheetOpen, setIsBoardsSheetOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "completed">("all");

  // Rapid Inline Task Capture State
  const [quickTitle, setQuickTitle] = useState("");
  const [quickPriority, setQuickPriority] = useState<TaskItem["priority"]>("p2");
  const [quickTag, setQuickTag] = useState("Dev");

  // Deep-link action routing
  useEffect(() => {
    if (actionParam === "new-task") router.push("/tasks/new");
    else if (actionParam === "new-project") router.push("/tasks/projects");
  }, [actionParam, router]);

  // Global event listeners routed directly to redesigned sub-pages
  useEffect(() => {
    const handleNewTaskEvent = () => {
      soundFX.playPop();
      router.push("/tasks/new");
    };
    const handleNewProjectEvent = () => {
      soundFX.playPop();
      router.push("/tasks/projects");
    };
    const handleOpenMatrixEvent = () => router.push("/tasks/matrix");
    const handleOpenKanbanEvent = () => router.push("/tasks/kanban");

    window.addEventListener("invictus:tasks-new-task", handleNewTaskEvent);
    window.addEventListener("invictus:tasks-new-project", handleNewProjectEvent);
    window.addEventListener("invictus:tasks-open-matrix", handleOpenMatrixEvent);
    window.addEventListener("invictus:tasks-open-kanban", handleOpenKanbanEvent);

    return () => {
      window.removeEventListener("invictus:tasks-new-task", handleNewTaskEvent);
      window.removeEventListener("invictus:tasks-new-project", handleNewProjectEvent);
      window.removeEventListener("invictus:tasks-open-matrix", handleOpenMatrixEvent);
      window.removeEventListener("invictus:tasks-open-kanban", handleOpenKanbanEvent);
    };
  }, [router]);

  const handleToggleTask = useCallback(
    async (task: TaskItem) => {
      const isDone = task.status === "completed";
      soundFX.playCompleteChime();
      soundFX.vibrate(15);
      try {
        await updateTaskMutation.mutateAsync({
          id: task.id,
          updates: {
            status: isDone ? "todo" : "completed",
            completedAt: isDone ? undefined : new Date().toISOString(),
          },
        });
        if (!isDone) {
          strobiToast.tasks(`Completed "${task.title}"`, {
            quip: "One win closer to a clear queue.",
          });
        } else {
          strobiToast.tasks(`Reopened "${task.title}"`);
        }
      } catch {
        strobiToast.error(`Couldn't update "${task.title}"`);
      }
    },
    [updateTaskMutation]
  );

  const handleQuickTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    soundFX.playPop();
    soundFX.vibrate(20);
    try {
      await createTaskMutation.mutateAsync({
        title,
        priority: quickPriority,
        projectTag: quickTag,
        status: "todo",
        subtasks: [],
      });
      setQuickTitle("");
      strobiToast.tasks(`Added "${title}"`, {
        description: `${quickPriority.toUpperCase()} · #${quickTag}`,
      });
    } catch {
      strobiToast.error(`Couldn't add "${title}"`);
    }
  };

  const totalTasks = tasks.length;
  const inProgressTasks = tasks.filter((t) => t.status === "in_progress").length;
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const pendingTasks = tasks.filter((t) => t.status !== "completed");
  const todayKey = format(new Date(), "yyyy-MM-dd");
  const dueTodayCount = pendingTasks.filter((t) => t.dueDate && t.dueDate.startsWith(todayKey)).length;
  const overdueCount = pendingTasks.filter((t) => t.dueDate && t.dueDate.slice(0, 10) < todayKey).length;
  const p1UrgentTasks = tasks.filter(
    (t) => t.priority === "p1" && t.status !== "completed"
  ).length;
  const velocityPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const isAllCompleted = totalTasks > 0 && pendingTasks.length === 0;

  const handleCheckAll = useCallback(async () => {
    if (totalTasks === 0) return;
    soundFX.playPop();
    soundFX.vibrate(20);

    if (isAllCompleted) {
      try {
        await Promise.all(
          tasks.map((t) =>
            updateTaskMutation.mutateAsync({
              id: t.id,
              updates: { status: "todo", completedAt: undefined },
            })
          )
        );
        strobiToast.tasks(`Reopened ${tasks.length} tasks`);
      } catch {
        strobiToast.error("Couldn't reset tasks");
      }
      return;
    }

    try {
      await Promise.all(
        pendingTasks.map((t) =>
          updateTaskMutation.mutateAsync({
            id: t.id,
            updates: { status: "completed", completedAt: new Date().toISOString() },
          })
        )
      );
      soundFX.playCompleteChime();
      strobiToast.tasks(`All ${totalTasks} tasks completed`, {
        quip: "Queue cleared. Great momentum.",
      });
    } catch {
      strobiToast.error("Couldn't complete all tasks");
    }
  }, [totalTasks, isAllCompleted, tasks, pendingTasks, updateTaskMutation]);

  const sortedTasks = useMemo(() => {
    return [...tasks]
      .filter((t) => {
        if (statusFilter === "pending") return t.status !== "completed";
        if (statusFilter === "completed") return t.status === "completed";
        return true;
      })
      .sort((a, b) => {
        const aDone = a.status === "completed" ? 1 : 0;
        const bDone = b.status === "completed" ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return (PRIORITY_ORDER[a.priority] ?? 2) - (PRIORITY_ORDER[b.priority] ?? 2);
      });
  }, [tasks, statusFilter]);

  const prioPillClass = (p: TaskItem["priority"], isDone: boolean) => {
    if (isDone) return "bg-[#F0ECE6] text-[#8E877E]";
    if (p === "p1") return "bg-[#F2A79A] text-ink";
    if (p === "p2") return "bg-[#E6BA62] text-ink";
    if (p === "p3") return "bg-[#67C7E4] text-ink";
    return "bg-[#F0ECE6] text-[#57524C]";
  };

  const strobiState: StrobiState = isAllCompleted
    ? "celebrate"
    : p1UrgentTasks > 0
    ? "focus"
    : "idle";

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)] text-ink pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[1040px] px-5 sm:px-8 pt-4 flex flex-col gap-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-3">
          <HeaderProfileActions />
          <div className="hidden lg:block" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                window.dispatchEvent(new CustomEvent("invictus:open-command-palette"));
              }}
              className="hidden lg:inline-flex items-center gap-2 h-10 px-4 rounded-full bg-surface text-ink font-mono text-[12px] font-medium hover:opacity-90 active:scale-95 transition-all cursor-pointer"
            >
              <Search className="size-3.5 text-[#57524C]" />
              <span>⌘K Search</span>
            </button>

            <button
              type="button"
              aria-label="Boards and views"
              onClick={() => {
                soundFX.playPop();
                setIsBoardsSheetOpen(true);
              }}
              className="size-10 rounded-full bg-surface flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
            >
              <MoreHorizontal className="size-5 text-ink stroke-[2.2]" />
            </button>
          </div>
        </header>

        {/* Hero Heading + Live Strobi Sticker */}
        <section className="flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <h1 className="font-heading text-[48px] sm:text-[56px] leading-[1.05] tracking-[-0.02em] text-ink">
              <span className="lg:hidden">Tasks</span>
              <span className="hidden lg:inline">Tasks &amp; Projects</span>
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-[13.5px] font-medium text-[#1B1917]/80">
              <span className="size-2 rounded-full bg-[#1B1917]" aria-hidden="true" />
              <span>
                {completedTasks} of {totalTasks} completed ·{" "}
                {p1UrgentTasks === 0 ? "All clear" : `${p1UrgentTasks} urgent`}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-surface font-mono text-[11.5px] font-semibold text-ink">
                {totalTasks} Total
              </span>
            </div>
          </div>

          <div className="rotate-6 shrink-0">
            <StrobiCompanion
              size={68}
              state={strobiState}
              gear="tasks"
              title="Strobi — Tap for a focus nudge"
            />
          </div>
        </section>

        {/* Hero Stat Cards (2 on mobile, 3 on laptop) */}
        <section className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
          {/* Card 1: Velocity (Gold) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/tasks/kanban");
            }}
            className="relative rounded-[24px] bg-[var(--pastel-gold)] p-4 sm:p-5 text-left flex flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            <span className="absolute -top-3 right-2.5 size-10 rounded-full bg-surface flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.1)]">
              <span className="size-8 rounded-full bg-[var(--pastel-mint)] flex items-center justify-center">
                <Check className="size-4 text-ink stroke-[2.8]" />
              </span>
            </span>
            <div className="pr-8">
              <p className="text-[16px] font-semibold text-ink leading-tight">
                <span className="lg:hidden">Resolved</span>
                <span className="hidden lg:inline">Tasks velocity</span>
              </p>
              <p className="text-[12.5px] text-[#1B1917]/70 mt-0.5">
                {completedTasks}/{totalTasks} resolved · {inProgressTasks} in progress
              </p>
            </div>
            <div>
              <p className="font-heading text-[36px] sm:text-[40px] leading-none text-ink tabular-nums">
                {velocityPct}%
              </p>
              <span className="text-[12.5px] text-[#1B1917]/70">
                {totalTasks === 0 ? "queue is clear" : `${totalTasks - completedTasks} remaining`}
              </span>
            </div>
          </button>

          {/* Card 2: Boards & views (White, laptop center) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setIsBoardsSheetOpen(true);
            }}
            className="hidden lg:flex relative rounded-[24px] bg-surface p-5 text-left flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            <span className="absolute -top-3 right-2.5 size-10 rounded-full bg-surface flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.1)]">
              <span className="size-8 rounded-full bg-[var(--pastel-sky)] flex items-center justify-center">
                <Kanban className="size-4 text-ink stroke-[2.2]" />
              </span>
            </span>
            <div className="pr-8">
              <p className="text-[16px] font-semibold text-ink leading-tight">Due today</p>
              <p className="text-[12.5px] text-[#57524C] mt-0.5">
                {overdueCount > 0 ? `${overdueCount} overdue · Tap for boards` : "No overdue · Tap for boards"}
              </p>
            </div>
            <div>
              <p className="font-heading text-[40px] leading-none text-ink tabular-nums">{dueTodayCount}</p>
              <span className="text-[12.5px] text-[#57524C]">
                {dueTodayCount === 0 ? "all caught up" : dueTodayCount === 1 ? "task due today" : "tasks due today"}
              </span>
            </div>
          </button>

          {/* Card 3: P1 Urgent (White on mobile, Sky on laptop) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/tasks/matrix");
            }}
            className="relative rounded-[24px] bg-surface lg:bg-[var(--pastel-sky)] p-4 sm:p-5 text-left flex flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            <span className="absolute -top-3 right-2.5 size-10 rounded-full bg-surface flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.1)]">
              <span className="size-8 rounded-full bg-[var(--pastel-coral)] flex items-center justify-center">
                <Zap className="size-4 text-ink stroke-[2.2]" />
              </span>
            </span>
            <div className="pr-8">
              <p className="text-[16px] font-semibold text-ink leading-tight">P1 Urgent</p>
              <p className="text-[12.5px] text-[#1B1917]/70 mt-0.5">
                {p1UrgentTasks} tags active
              </p>
            </div>
            <div>
              <p className="font-heading text-[36px] sm:text-[40px] leading-none text-ink tabular-nums">
                {p1UrgentTasks}
              </p>
              <span className="text-[12.5px] text-[#1B1917]/70">prioritize ruthlessly</span>
            </div>
          </button>
        </section>

        {/* Loading Skeleton OR Empty State OR Populated Task Stream */}
        {isLoading ? (
          <TasksLoadingSkeleton />
        ) : tasks.length === 0 ? (
          <section className="flex-1 flex flex-col items-center justify-center text-center py-10 sm:py-16 gap-5">
            <div className="flex items-center justify-center gap-1.5">
              <span className="size-14 rounded-[18px] bg-surface ring-[4px] ring-white sticker-cut flex items-center justify-center -rotate-6 translate-y-1">
                <ListChecks className="size-6 text-ink stroke-[2.1]" />
              </span>
              <span className="relative z-10 size-16 rounded-[20px] bg-[var(--pastel-gold)] ring-[4px] ring-white sticker-cut flex items-center justify-center -translate-y-1">
                <Zap className="size-7 text-ink stroke-[2.1]" />
              </span>
              <span className="size-14 rounded-[18px] bg-[var(--pastel-sky)] ring-[4px] ring-white sticker-cut flex items-center justify-center rotate-6 translate-y-1">
                <FolderKanban className="size-6 text-ink stroke-[2.1]" />
              </span>
            </div>

            <div className="space-y-1.5 max-w-sm">
              <h2 className="font-heading text-[40px] sm:text-[48px] leading-[1.05] tracking-[-0.02em] text-ink">
                Queue is clear.
              </h2>
              <p className="text-[15px] text-[#1B1917]/75">
                Capture your #1 priority for today to get into flow state.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 w-full max-w-xs sm:max-w-none pt-1">
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  router.push("/tasks/new");
                }}
                className="h-13 sm:h-12 px-7 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <Plus className="size-4.5 stroke-[2.4]" />
                <span>Capture first task</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  router.push("/tasks/kanban");
                }}
                className="h-13 sm:h-12 px-7 rounded-full bg-surface text-ink text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <Kanban className="size-4.5 stroke-[2.2]" />
                <span>Kanban &amp; Matrix</span>
              </button>
            </div>
          </section>
        ) : (
          <div className="space-y-4">
            {/* Quick Capture Dock */}
            <form
              onSubmit={handleQuickTaskSubmit}
              className="rounded-[24px] bg-surface p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shadow-[0_2px_10px_rgba(23,21,19,0.04)]"
            >
              <input
                type="text"
                aria-label="New task title"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="What needs to get done next?"
                className="flex-1 h-11 rounded-full bg-[#F7F4EF] px-4 text-[14.5px] font-medium text-ink placeholder:text-[#8E877E] outline-none"
              />
              <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
                <div className="flex items-center gap-1">
                  {(["p1", "p2", "p3", "p4"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        soundFX.playPop();
                        setQuickPriority(p);
                      }}
                      className={cn(
                        "h-8 px-2.5 rounded-full font-mono text-[11px] font-semibold uppercase cursor-pointer transition-colors",
                        quickPriority === p
                          ? "bg-[#1B1917] text-white"
                          : "bg-surface-recessed text-[#57524C] hover:bg-[#E7E1D8]"
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <select
                  aria-label="Task tag"
                  value={quickTag}
                  onChange={(e) => setQuickTag(e.target.value)}
                  className="h-8 px-2.5 rounded-full bg-surface-recessed font-mono text-[11px] font-semibold text-ink outline-none cursor-pointer"
                >
                  <option value="Dev">#Dev</option>
                  <option value="Study">#Study</option>
                  <option value="Life">#Life</option>
                  <option value="Work">#Work</option>
                </select>
                <button
                  type="submit"
                  disabled={!quickTitle.trim() || createTaskMutation.isPending}
                  className="h-9 px-4 rounded-full bg-[#1B1917] text-white text-[13px] font-semibold disabled:opacity-40 cursor-pointer active:scale-95 transition-transform"
                >
                  Add
                </button>
              </div>
            </form>

            {/* Section Header + Pills */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-heading text-[22px] sm:text-[24px] leading-tight text-ink">
                Active queue
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => router.push("/tasks/kanban")}
                  className="h-9 px-3.5 rounded-full bg-surface text-ink text-[12.5px] font-semibold cursor-pointer"
                >
                  Kanban
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/tasks/matrix")}
                  className="h-9 px-3.5 rounded-full bg-surface text-ink text-[12.5px] font-semibold cursor-pointer hidden sm:inline-flex items-center"
                >
                  Matrix
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    router.push("/tasks/new");
                  }}
                  className="h-9 px-3.5 rounded-full bg-[#1B1917] text-white text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="size-3.5 stroke-[2.5]" />
                  <span>Task</span>
                </button>
              </div>
            </div>

            {/* Filter Pills (All / Due / Done) + Bulk Check All */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface/55">
                {(
                  [
                    { id: "all", label: "All", count: totalTasks },
                    { id: "pending", label: "Due", count: pendingTasks.length },
                    { id: "completed", label: "Done", count: completedTasks },
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        soundFX.playPop();
                        setStatusFilter(tab.id);
                      }}
                      className={cn(
                        "h-8 px-3 rounded-full text-[12px] font-semibold transition-all cursor-pointer inline-flex items-center gap-1",
                        active
                          ? "bg-[#1B1917] text-[#FAF7F2]"
                          : "text-[#1B1917]/70 hover:text-[#1B1917]"
                      )}
                    >
                      <span>{tab.label}</span>
                      <span className="font-mono text-[11px] opacity-80 tabular-nums">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleCheckAll}
                className="h-8 px-3 rounded-full bg-surface/75 hover:bg-surface-hover text-ink text-[12px] font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <CheckCheck className="size-3.5" />
                <span>{isAllCompleted ? "Reopen all" : "Check all"}</span>
              </button>
            </div>

            {/* Filtered Empty State */}
            {sortedTasks.length === 0 ? (
              <div className="rounded-[24px] bg-surface/80 p-7 text-center space-y-2">
                <Target className="size-6 text-[#6F6A62] mx-auto" />
                <p className="text-[14px] font-medium text-ink">
                  {statusFilter === "pending"
                    ? "All caught up! Nothing left due."
                    : "No completed tasks yet."}
                </p>
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className="text-[12.5px] font-semibold text-ink underline underline-offset-2 cursor-pointer"
                >
                  Show all tasks
                </button>
              </div>
            ) : (
              /* Split-Interactive Task Cards: Circle toggles done, Body opens /tasks/[taskId] */
              <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-2 lg:gap-3">
                {sortedTasks.map((task) => {
                  const isDone = task.status === "completed";
                  return (
                    <div
                      key={task.id}
                      className={cn(
                        "rounded-[22px] px-4 py-3.5 flex items-center justify-between gap-3 transition-all",
                        isDone
                          ? "bg-surface/65"
                          : "bg-surface shadow-[0_2px_8px_rgba(23,21,19,0.04)]"
                      )}
                    >
                      <button
                        type="button"
                        aria-label={isDone ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`}
                        onClick={() => handleToggleTask(task)}
                        className={cn(
                          "size-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-90",
                          isDone
                            ? "bg-[#1B1917] text-white"
                            : "border-2 border-[#1B1917]/30 hover:border-[#1B1917]"
                        )}
                      >
                        {isDone && <Check className="size-3.5 stroke-[2.8]" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playPop();
                          router.push(`/tasks/${task.id}`);
                        }}
                        className="min-w-0 flex-1 flex items-center justify-between gap-2.5 text-left cursor-pointer group"
                      >
                        <span className="min-w-0">
                          <span
                            className={cn(
                              "block text-[15.5px] font-semibold leading-tight truncate",
                              isDone ? "text-[#57524C] line-through" : "text-ink"
                            )}
                          >
                            {task.title}
                          </span>
                          <span className="block text-[12.5px] text-[#57524C] mt-0.5 truncate">
                            #{task.projectTag || "General"} ·{" "}
                            {task.status === "in_progress"
                              ? "In progress"
                              : isDone
                              ? "Done"
                              : "To do"}
                          </span>
                        </span>

                        <span className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={cn(
                              "px-2.5 py-0.5 rounded-full font-mono text-[11px] font-semibold uppercase",
                              prioPillClass(task.priority, isDone)
                            )}
                          >
                            {task.priority}
                          </span>
                          <ChevronRight className="size-4 text-[#A39D94] group-hover:text-[#1B1917] transition-colors" />
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Boards & Views Bottom Sheet */}
      <BottomSheet
        open={isBoardsSheetOpen}
        onOpenChange={setIsBoardsSheetOpen}
        title="Boards & views"
      >
        <div className="divide-y divide-[#F0ECE6] py-1">
          {[
            { label: "Kanban board", sub: "To Do, Doing, Review & Done", icon: Kanban, bg: "bg-[var(--pastel-gold)]", href: "/tasks/kanban" },
            { label: "Priority matrix", sub: "Eisenhower urgency vs impact", icon: Grid2x2, bg: "bg-[var(--pastel-coral)]", href: "/tasks/matrix" },
            { label: "Project streams", sub: "Group deliverables by tag", icon: FolderKanban, bg: "bg-[var(--pastel-sky)]", href: "/tasks/projects" },
            { label: "Completed archive", sub: `${completedTasks} finished tasks`, icon: Archive, bg: "bg-[var(--pastel-mint)]", href: "/tasks/archive" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setIsBoardsSheetOpen(false);
                  router.push(item.href);
                }}
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-80"
              >
                <span className="flex items-center gap-3">
                  <span className={cn("size-10 rounded-full flex items-center justify-center shrink-0", item.bg)}>
                    <Icon className="size-4.5 text-ink stroke-[2.2]" />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-ink">{item.label}</span>
                    <span className="block text-[12.5px] text-[#57524C] mt-0.5">{item.sub}</span>
                  </span>
                </span>
                <ChevronRight className="size-4.5 text-[#A39D94]" />
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)]" />}>
      <TasksPageContent />
    </Suspense>
  );
}

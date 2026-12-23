"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Plus,
  ArrowRight,
  ArrowLeft,
  Check,
  RotateCcw,
} from "lucide-react";
import { useTasks, useUpdateTask, useCreateTask } from "@/lib/queries/tasks";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import type { TaskItem } from "@/types";

const STAGES: { id: TaskItem["status"]; label: string; dot: string }[] = [
  { id: "todo", label: "To Do", dot: "bg-[#E6BA62]" },
  { id: "in_progress", label: "Doing", dot: "bg-[#67C7E4]" },
  { id: "review", label: "Review", dot: "bg-[#C5B4E3]" },
];

const QUICK_STARTERS = [
  { title: "Review sprint specs", short: "Specs", tag: "Work" },
  { title: "Ship onboarding polish", short: "Polish", tag: "Dev" },
  { title: "Run QA checklist", short: "QA pass", tag: "Dev" },
];

function KanbanSticker() {
  return (
    <svg width="82" height="72" viewBox="0 0 88 76" fill="none" className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]" aria-hidden="true">
      <rect x="6" y="8" width="76" height="58" rx="16" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="8" />
      <rect x="13" y="16" width="18" height="44" rx="6" fill="#E6BA62" stroke="#1B1917" strokeWidth="2.2" />
      <rect x="35" y="16" width="18" height="36" rx="6" fill="#67C7E4" stroke="#1B1917" strokeWidth="2.2" />
      <rect x="57" y="16" width="18" height="28" rx="6" fill="#8FD1A2" stroke="#1B1917" strokeWidth="2.2" />
      <circle cx="22" cy="24" r="2.2" fill="#1B1917" />
      <circle cx="44" cy="24" r="2.2" fill="#1B1917" />
      <circle cx="66" cy="24" r="2.2" fill="#1B1917" />
    </svg>
  );
}

function KanbanPageContent() {
  const router = useRouter();
  const { data: tasks = [] } = useTasks();
  const updateTaskMutation = useUpdateTask();
  const createTaskMutation = useCreateTask();

  const [activeTab, setActiveTab] = useState<"board" | "done">("board");
  const [mobileStage, setMobileStage] = useState<TaskItem["status"]>("todo");
  const [sprintFocus, setSprintFocus] = useState("");
  const [editingFocus, setEditingFocus] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("invictus_sprint_focus");
      if (saved) setSprintFocus(saved);
    } catch {}
  }, []);

  const saveSprintFocus = (val: string) => {
    setSprintFocus(val.trim());
    setEditingFocus(false);
    try {
      localStorage.setItem("invictus_sprint_focus", val.trim());
    } catch {}
  };

  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;
  const completedTasks = tasks.filter((t) => t.status === "completed");
  const activeCount = tasks.length - completedTasks.length;

  const moveStage = (task: TaskItem, direction: 1 | -1) => {
    const order: TaskItem["status"][] = ["todo", "in_progress", "review", "completed"];
    const idx = order.indexOf(task.status);
    const nextIdx = Math.max(0, Math.min(order.length - 1, idx + direction));
    const nextStatus = order[nextIdx];
    soundFX.playPop();
    updateTaskMutation.mutate({
      id: task.id,
      updates: {
        status: nextStatus,
        ...(nextStatus === "completed" ? { completedAt: new Date().toISOString() } : {}),
      },
    });
  };

  const addStarter = (title: string, tag: string) => {
    soundFX.playCompleteChime();
    createTaskMutation.mutate({
      title,
      priority: "p2",
      projectTag: tag,
      status: "todo",
      subtasks: [],
    });
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[960px] px-5 sm:px-8 pt-4 space-y-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/tasks");
            }}
            aria-label="Back to Tasks"
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>
        </header>

        {/* Hero Heading + Sticker */}
        <section className="flex items-start justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <h1 className="font-heading text-[52px] sm:text-[60px] leading-[0.95] tracking-[-0.02em] text-[#1B1917]">
              Kanban
            </h1>
            {editingFocus ? (
              <input
                type="text"
                autoFocus
                defaultValue={sprintFocus}
                placeholder="Ship v1.8 polish before Friday"
                onBlur={(e) => saveSprintFocus(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveSprintFocus(e.currentTarget.value);
                  if (e.key === "Escape") setEditingFocus(false);
                }}
                className="h-9 w-full max-w-[280px] rounded-full bg-white px-4 text-[13.5px] font-medium text-[#1B1917] outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setEditingFocus(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] cursor-pointer"
              >
                {!sprintFocus && <Plus className="size-3.5 stroke-[2.2]" />}
                <span className="truncate max-w-[220px]">{sprintFocus || "Add sprint focus"}</span>
              </button>
            )}
            <p className="text-[13.5px] font-medium text-[#1B1917]/75">
              {activeCount} active · 4 workflow stages
            </p>
          </div>
          <div className="rotate-6 shrink-0">
            <KanbanSticker />
          </div>
        </section>

        {/* Underline Tabs */}
        <nav aria-label="Kanban view" className="grid grid-cols-2 border-b border-[#1B1917]/15">
          {(["board", "done"] as const).map((tab) => (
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
                  : "text-[#1B1917]/55 border-transparent hover:text-[#1B1917]/80"
              )}
            >
              {tab === "board" ? "Board" : "Done"}
            </button>
          ))}
        </nav>

        {activeTab === "board" ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[16.5px] font-semibold text-[#1B1917]">Active workflow</h2>
              <span className="text-[13px] text-[#1B1917]/65">To Do · Doing · Review</span>
            </div>

            {/* Add a card CTA */}
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                router.push("/tasks/new");
              }}
              className="w-full rounded-[24px] bg-white p-5 flex items-center gap-4 text-left active:scale-[0.985] transition-transform cursor-pointer"
            >
              <span className="size-11 rounded-full bg-[#1B1917] text-white flex items-center justify-center shrink-0">
                <Plus className="size-5 stroke-[2.4]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold text-[#1B1917]">Add a card</span>
                <span className="block text-[13.5px] text-[#57524C]">
                  Drop a task into To Do, Doing, or Review, or use a quick starter below.
                </span>
              </span>
            </button>

            {/* Stat Pair */}
            <div className="grid grid-cols-2 gap-3.5">
              <div className="rounded-[24px] bg-white p-5">
                <div className="font-heading text-[42px] leading-none text-[#1B1917] tabular-nums">
                  {inProgressCount}
                </div>
                <p className="text-[13px] font-medium text-[#57524C] mt-1.5">in progress</p>
              </div>
              <div className="rounded-[24px] bg-white p-5">
                <div className="font-heading text-[42px] leading-none text-[#1B1917] tabular-nums">
                  {completedTasks.length}
                </div>
                <p className="text-[13px] font-medium text-[#57524C] mt-1.5">completed</p>
              </div>
            </div>

            {/* Mobile Stage Pills */}
            <div className="flex lg:hidden items-center gap-2">
              {STAGES.map((stage) => {
                const count = tasks.filter((t) => t.status === stage.id).length;
                const active = mobileStage === stage.id;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      setMobileStage(stage.id);
                    }}
                    className={cn(
                      "flex-1 h-10 rounded-full text-[13px] font-semibold transition-colors cursor-pointer",
                      active ? "bg-[#1B1917] text-white" : "bg-white text-[#1B1917]"
                    )}
                  >
                    {stage.label} {count}
                  </button>
                );
              })}
            </div>

            {/* Quick Starters (visually distinct quiet dashed chips) */}
            <div className="grid grid-cols-3 gap-2">
              {QUICK_STARTERS.map((s) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => addStarter(s.title, s.tag)}
                  className="h-9 px-3 rounded-full border border-dashed border-[#1B1917]/30 bg-white/45 text-[12px] font-medium text-[#1B1917]/85 hover:bg-white/80 hover:text-[#1B1917] active:scale-95 transition-all cursor-pointer truncate"
                >
                  <span className="lg:hidden">+ {s.short}</span>
                  <span className="hidden lg:inline">+ {s.title}</span>
                </button>
              ))}
            </div>

            {/* Desktop 3-Column Board */}
            <div className="hidden lg:grid grid-cols-3 gap-3.5">
              {STAGES.map((stage) => {
                const stageTasks = tasks.filter((t) => t.status === stage.id);
                return (
                  <div key={stage.id} className="rounded-[24px] bg-white p-4 min-h-[220px] flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-[#1B1917]">
                        <span className={cn("size-2.5 rounded-full", stage.dot)} />
                        <span>{stage.label}</span>
                      </span>
                      <span className="font-mono text-[12px] text-[#57524C]">{stageTasks.length}</span>
                    </div>

                    {stageTasks.length === 0 ? (
                      <div className="flex-1 flex items-center justify-center text-[13px] text-[#8E877E]">
                        No cards yet
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {stageTasks.map((t) => (
                          <div key={t.id} className="rounded-[18px] bg-[#FAF7F2] p-3 space-y-2">
                            <button
                              type="button"
                              onClick={() => router.push(`/tasks/${t.id}`)}
                              className="text-left text-[14px] font-semibold text-[#1B1917] block w-full cursor-pointer"
                            >
                              {t.title}
                            </button>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] uppercase text-[#57524C]">{t.priority}</span>
                              <div className="flex items-center gap-1">
                                {stage.id !== "todo" && (
                                  <button
                                    type="button"
                                    aria-label="Move back"
                                    onClick={() => moveStage(t, -1)}
                                    className="size-7 rounded-full bg-white flex items-center justify-center cursor-pointer"
                                  >
                                    <ArrowLeft className="size-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  aria-label="Move forward"
                                  onClick={() => moveStage(t, 1)}
                                  className="size-7 rounded-full bg-[#1B1917] text-white flex items-center justify-center cursor-pointer"
                                >
                                  {stage.id === "review" ? <Check className="size-3.5" /> : <ArrowRight className="size-3.5" />}
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Mobile Active Stage List */}
            <div className="lg:hidden space-y-2.5">
              {tasks
                .filter((t) => t.status === mobileStage)
                .map((t) => (
                  <div key={t.id} className="rounded-[22px] bg-white p-4 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => router.push(`/tasks/${t.id}`)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="text-[15px] font-semibold text-[#1B1917] truncate">{t.title}</p>
                      <p className="font-mono text-[11px] uppercase text-[#57524C] mt-0.5">{t.priority} · #{t.projectTag || "General"}</p>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {mobileStage !== "todo" && (
                        <button
                          type="button"
                          onClick={() => moveStage(t, -1)}
                          className="size-8 rounded-full bg-[#F2EEE8] flex items-center justify-center cursor-pointer"
                        >
                          <ArrowLeft className="size-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => moveStage(t, 1)}
                        className="size-8 rounded-full bg-[#1B1917] text-white flex items-center justify-center cursor-pointer"
                      >
                        {mobileStage === "review" ? <Check className="size-4" /> : <ArrowRight className="size-4" />}
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {completedTasks.length === 0 ? (
              <div className="rounded-[24px] bg-white p-8 text-center text-[14.5px] text-[#57524C]">
                Finished cards will appear here.
              </div>
            ) : (
              completedTasks.map((t) => (
                <div key={t.id} className="rounded-[22px] bg-white/85 px-4 py-3.5 flex items-center justify-between gap-3">
                  <span className="text-[15px] font-semibold text-[#57524C] line-through truncate">{t.title}</span>
                  <button
                    type="button"
                    onClick={() => updateTaskMutation.mutate({ id: t.id, updates: { status: "todo", completedAt: undefined } })}
                    className="h-8 px-3 rounded-full bg-[#F2EEE8] text-[#1B1917] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>Restore</span>
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TasksKanbanPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)]" />}>
      <KanbanPageContent />
    </Suspense>
  );
}

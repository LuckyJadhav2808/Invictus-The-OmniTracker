"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Plus, Check } from "lucide-react";
import { useTasks, useUpdateTask, useCreateTask } from "@/lib/queries/tasks";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import type { TaskItem } from "@/types";

const QUADRANTS: { priority: TaskItem["priority"]; label: string; short: string; dot: string; empty: string }[] = [
  { priority: "p1", label: "Do First", short: "Do", dot: "bg-[#F2A79A]", empty: "No urgent tasks here" },
  { priority: "p2", label: "Schedule", short: "Plan", dot: "bg-[#E6BA62]", empty: "No scheduled tasks here" },
  { priority: "p3", label: "Delegate", short: "Pass", dot: "bg-[#F3D87B]", empty: "No delegated tasks here" },
  { priority: "p4", label: "Backlog / Low", short: "Low", dot: "bg-[#67C7E4]", empty: "No backlog tasks here" },
];

const QUICK_STARTERS = [
  { title: "Ship P1 hotfix", short: "Hotfix", priority: "p1" as const },
  { title: "Review client brief", short: "Brief", priority: "p2" as const },
  { title: "Audit Q4 backlog", short: "Audit", priority: "p4" as const },
];

function MatrixSticker() {
  return (
    <svg width="80" height="74" viewBox="0 0 84 78" fill="none" className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]" aria-hidden="true">
      <rect x="6" y="6" width="72" height="66" rx="18" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="8" />
      <rect x="13" y="13" width="27" height="24" rx="8" fill="#F2A79A" stroke="#1B1917" strokeWidth="2.2" />
      <rect x="44" y="13" width="27" height="24" rx="8" fill="#F3D87B" stroke="#1B1917" strokeWidth="2.2" />
      <rect x="13" y="41" width="27" height="24" rx="8" fill="#67C7E4" stroke="#1B1917" strokeWidth="2.2" />
      <rect x="44" y="41" width="27" height="24" rx="8" fill="#8FD1A2" stroke="#1B1917" strokeWidth="2.2" />
    </svg>
  );
}

function MatrixPageContent() {
  const router = useRouter();
  const { data: tasks = [] } = useTasks();
  const updateTaskMutation = useUpdateTask();
  const createTaskMutation = useCreateTask();

  const [activeTab, setActiveTab] = useState<"quadrants" | "triage">("quadrants");
  const [mobilePrio, setMobilePrio] = useState<TaskItem["priority"]>("p1");
  const [ruleText, setRuleText] = useState("");
  const [editingRule, setEditingRule] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("invictus_priority_rule");
      if (saved) setRuleText(saved);
    } catch {}
  }, []);

  const saveRule = (val: string) => {
    setRuleText(val.trim());
    setEditingRule(false);
    try {
      localStorage.setItem("invictus_priority_rule", val.trim());
    } catch {}
  };

  const openTasks = tasks.filter((t) => t.status !== "completed");
  const p1Tasks = openTasks.filter((t) => t.priority === "p1");
  const p2Tasks = openTasks.filter((t) => t.priority === "p2");

  const completeTask = (task: TaskItem) => {
    soundFX.playCompleteChime();
    updateTaskMutation.mutate({
      id: task.id,
      updates: { status: "completed", completedAt: new Date().toISOString() },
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
              Matrix
            </h1>
            {editingRule ? (
              <input
                type="text"
                autoFocus
                defaultValue={ruleText}
                placeholder="Max 2 P1 urgent tasks per day"
                onBlur={(e) => saveRule(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveRule(e.currentTarget.value);
                  if (e.key === "Escape") setEditingRule(false);
                }}
                className="h-9 w-full max-w-[280px] rounded-full bg-white px-4 text-[13.5px] font-medium text-[#1B1917] outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setEditingRule(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] cursor-pointer"
              >
                {!ruleText && <Plus className="size-3.5 stroke-[2.2]" />}
                <span className="truncate max-w-[220px]">{ruleText || "Add priority rule"}</span>
              </button>
            )}
            <p className="text-[13.5px] font-medium text-[#1B1917]/75">
              {openTasks.length} active · 4 quadrants
            </p>
          </div>
          <div className="rotate-[-6deg] shrink-0">
            <MatrixSticker />
          </div>
        </section>

        {/* Underline Tabs */}
        <nav aria-label="Matrix view" className="grid grid-cols-2 border-b border-[#1B1917]/15">
          {(["quadrants", "triage"] as const).map((tab) => (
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
              {tab === "quadrants" ? "Quadrants" : "P1 Triage"}
            </button>
          ))}
        </nav>

        {activeTab === "quadrants" ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[16.5px] font-semibold text-[#1B1917]">Priority matrix</h2>
              <span className="text-[13px] text-[#1B1917]/65">Urgency vs. impact</span>
            </div>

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
                <span className="block text-[16px] font-semibold text-[#1B1917]">Add a task</span>
                <span className="block text-[13.5px] text-[#57524C]">
                  Sort into Do First, Schedule, Delegate, or Backlog, or pick a quick starter below.
                </span>
              </span>
            </button>

            {/* Stat Pair */}
            <div className="grid grid-cols-2 gap-3.5">
              <div className="rounded-[24px] bg-white p-5">
                <div className="font-heading text-[42px] leading-none text-[#1B1917] tabular-nums">
                  {p1Tasks.length}
                </div>
                <p className="text-[13px] font-medium text-[#57524C] mt-1.5">do first (P1)</p>
              </div>
              <div className="rounded-[24px] bg-white p-5">
                <div className="font-heading text-[42px] leading-none text-[#1B1917] tabular-nums">
                  {p2Tasks.length}
                </div>
                <p className="text-[13px] font-medium text-[#57524C] mt-1.5">scheduled (P2)</p>
              </div>
            </div>

            {/* Mobile Quadrant Filter Pills */}
            <div className="flex lg:hidden items-center gap-1.5">
              {QUADRANTS.map((q) => {
                const count = openTasks.filter((t) => t.priority === q.priority).length;
                return (
                  <button
                    key={q.priority}
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      setMobilePrio(q.priority);
                    }}
                    className={cn(
                      "flex-1 h-9 rounded-full text-[12.5px] font-semibold cursor-pointer",
                      mobilePrio === q.priority ? "bg-[#1B1917] text-white" : "bg-white text-[#1B1917]"
                    )}
                  >
                    {q.short} {count}
                  </button>
                );
              })}
            </div>

            {/* Quick Starters */}
            <div className="grid grid-cols-3 gap-2.5">
              {QUICK_STARTERS.map((s) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => {
                    soundFX.playCompleteChime();
                    createTaskMutation.mutate({
                      title: s.title,
                      priority: s.priority,
                      projectTag: "Work",
                      status: "todo",
                      subtasks: [],
                    });
                  }}
                  className="h-11 px-3 rounded-full bg-white text-[13px] font-semibold text-[#1B1917] hover:bg-[#FAF7F2] active:scale-95 transition-all cursor-pointer truncate"
                >
                  <span className="lg:hidden">+ {s.short}</span>
                  <span className="hidden lg:inline">+ {s.title}</span>
                </button>
              ))}
            </div>

            {/* Desktop 2x2 Quadrant Grid */}
            <div className="hidden lg:grid grid-cols-2 gap-3.5">
              {QUADRANTS.map((q) => {
                const qTasks = openTasks.filter((t) => t.priority === q.priority);
                return (
                  <div key={q.priority} className="rounded-[24px] bg-white p-5 min-h-[180px] flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-[#1B1917]">
                        <span className={cn("size-2.5 rounded-full", q.dot)} />
                        <span>{q.label}</span>
                      </span>
                      <span className="font-mono text-[12px] text-[#57524C]">{qTasks.length}</span>
                    </div>
                    {qTasks.length === 0 ? (
                      <div className="flex-1 flex items-center justify-center text-[13px] text-[#8E877E]">
                        {q.empty}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {qTasks.map((t) => (
                          <div key={t.id} className="rounded-[16px] bg-[#FAF7F2] px-3.5 py-2.5 flex items-center justify-between gap-2">
                            <span className="text-[14px] font-semibold text-[#1B1917] truncate">{t.title}</span>
                            <button
                              type="button"
                              aria-label="Complete task"
                              onClick={() => completeTask(t)}
                              className="size-7 rounded-full border border-[#1B1917]/25 hover:bg-[#1B1917] hover:text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                            >
                              <Check className="size-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Mobile Active Quadrant List */}
            <div className="lg:hidden space-y-2.5">
              {openTasks
                .filter((t) => t.priority === mobilePrio)
                .map((t) => (
                  <div key={t.id} className="rounded-[22px] bg-white px-4 py-3.5 flex items-center justify-between gap-3">
                    <span className="text-[15px] font-semibold text-[#1B1917] truncate">{t.title}</span>
                    <button
                      type="button"
                      onClick={() => completeTask(t)}
                      className="size-8 rounded-full border border-[#1B1917]/25 hover:bg-[#1B1917] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Check className="size-4" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {p1Tasks.length === 0 ? (
              <div className="rounded-[24px] bg-white p-8 text-center text-[14.5px] text-[#57524C]">
                Zero urgent fires right now. Focus on scheduled P2 work.
              </div>
            ) : (
              p1Tasks.map((t) => (
                <div key={t.id} className="rounded-[22px] bg-white px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-[#1B1917] truncate">{t.title}</p>
                    <p className="text-[12.5px] text-[#57524C] mt-0.5">#{t.projectTag || "General"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => completeTask(t)}
                    className="h-9 px-3.5 rounded-full bg-[#1B1917] text-white text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Check className="size-3.5" />
                    <span>Done</span>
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

export default function TasksMatrixPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)]" />}>
      <MatrixPageContent />
    </Suspense>
  );
}

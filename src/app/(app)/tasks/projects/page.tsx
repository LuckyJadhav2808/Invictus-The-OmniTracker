"use client";

import { useState, useMemo, Suspense } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Plus, Search, Check } from "lucide-react";
import { useTasks, useUpdateTask, useCreateTask } from "@/lib/queries/tasks";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

const STREAM_STARTERS = [
  { label: "+ Launch · v2", short: "+ Launch v2", tag: "Dev", title: "Finalize v2 launch notes" },
  { label: "+ Ops · Audit", short: "+ Ops audit", tag: "Work", title: "Weekly ops audit" },
  { label: "+ Design · QA", short: "+ Design QA", tag: "Study", title: "Run design QA pass" },
];

function FolderSticker() {
  return (
    <svg width="84" height="72" viewBox="0 0 88 74" fill="none" className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]" aria-hidden="true">
      <path
        d="M12 20C12 15.6 15.6 12 20 12H33L40 20H68C72.4 20 76 23.6 76 28V54C76 58.4 72.4 62 68 62H20C15.6 62 12 58.4 12 54V20Z"
        fill="#FFFFFF"
        stroke="#FFFFFF"
        strokeWidth="10"
        strokeLinejoin="round"
      />
      <path
        d="M12 20C12 15.6 15.6 12 20 12H33L40 20H68C72.4 20 76 23.6 76 28V54C76 58.4 72.4 62 68 62H20C15.6 62 12 58.4 12 54V20Z"
        fill="#F3D87B"
        stroke="#1B1917"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="48" r="13" fill="#8FD1A2" stroke="#1B1917" strokeWidth="2.2" />
      <path d="M54.5 48L58.5 52L66 44" stroke="#1B1917" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ProjectsPageContent() {
  const router = useRouter();
  const { data: tasks = [] } = useTasks();
  const updateTaskMutation = useUpdateTask();
  const createTaskMutation = useCreateTask();

  const [activeTab, setActiveTab] = useState<"active" | "shipped">("active");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const openCount = tasks.filter((t) => t.status !== "completed").length;
  const p1Count = tasks.filter((t) => t.priority === "p1" && t.status !== "completed").length;

  const streams = useMemo(() => {
    const map = new Map<string, { total: number; completed: number }>();
    tasks.forEach((t) => {
      const tag = t.projectTag || "General";
      const curr = map.get(tag) || { total: 0, completed: 0 };
      curr.total += 1;
      if (t.status === "completed") curr.completed += 1;
      map.set(tag, curr);
    });
    return Array.from(map.entries()).map(([name, s]) => ({
      name,
      ...s,
      pct: s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0,
    }));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesTab = activeTab === "active" ? t.status !== "completed" : t.status === "completed";
      const matchesTag = selectedTag === "all" || (t.projectTag || "General") === selectedTag;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.projectTag || "General").toLowerCase().includes(q);
      return matchesTab && matchesTag && matchesQuery;
    });
  }, [tasks, activeTab, selectedTag, searchQuery]);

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
            <h1 className="font-heading text-[52px] sm:text-[60px] leading-[1.05] tracking-[-0.02em] text-[#1B1917]">
              Projects
            </h1>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                router.push("/tasks/new");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] cursor-pointer"
            >
              <Plus className="size-3.5 stroke-[2.2]" />
              <span>Add active stream</span>
            </button>
            <p className="text-[13.5px] font-medium text-[#1B1917]/75">
              {streams.length} streams · {tasks.length} deliverables
            </p>
          </div>
          <div className="rotate-6 shrink-0">
            <FolderSticker />
          </div>
        </section>

        {/* Underline Tabs */}
        <nav aria-label="Projects view" className="grid grid-cols-2 border-b border-[#1B1917]/15">
          {(["active", "shipped"] as const).map((tab) => (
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
              {tab === "active" ? "Active" : "Shipped"}
            </button>
          ))}
        </nav>

        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[16.5px] font-semibold text-[#1B1917]">Deliverables</h2>
            <span className="text-[13px] text-[#1B1917]/65">by stream</span>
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
              <span className="block text-[16px] font-semibold text-[#1B1917]">Capture deliverable</span>
              <span className="block text-[13.5px] text-[#57524C]">
                Group tasks by project stream, or pick a quick starter below.
              </span>
            </span>
          </button>

          {/* Stat Pair */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="rounded-[24px] bg-white p-5">
              <div className="font-heading text-[42px] leading-none text-[#1B1917] tabular-nums">
                {openCount}
              </div>
              <p className="text-[13px] font-medium text-[#57524C] mt-1.5">open deliverables</p>
            </div>
            <div className="rounded-[24px] bg-white p-5">
              <div className="font-heading text-[42px] leading-none text-[#1B1917] tabular-nums">
                {p1Count}
              </div>
              <p className="text-[13px] font-medium text-[#57524C] mt-1.5">P1 urgent</p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="size-4 text-[#8E877E] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search deliverables, streams, or tags…"
              className="w-full h-12 rounded-full bg-white pl-11 pr-4 text-[14.5px] font-medium text-[#1B1917] placeholder:text-[#8E877E] outline-none"
            />
          </div>

          {/* Starter Pills */}
          <div className="grid grid-cols-3 gap-2.5">
            {STREAM_STARTERS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  soundFX.playCompleteChime();
                  createTaskMutation.mutate({
                    title: s.title,
                    priority: "p2",
                    projectTag: s.tag,
                    status: "todo",
                    subtasks: [],
                  });
                }}
                className="h-11 px-3 rounded-full bg-white text-[13px] font-semibold text-[#1B1917] hover:bg-[#FAF7F2] active:scale-95 transition-all cursor-pointer truncate"
              >
                <span className="lg:hidden">{s.short}</span>
                <span className="hidden lg:inline">{s.label}</span>
              </button>
            ))}
          </div>

          {/* Stream Progress Cards */}
          {streams.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {streams.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => setSelectedTag(selectedTag === s.name ? "all" : s.name)}
                  className={cn(
                    "rounded-[22px] bg-white p-4 text-left space-y-2 cursor-pointer transition-all",
                    selectedTag === s.name ? "ring-2 ring-[#1B1917]" : "hover:bg-[#FAF7F2]"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-semibold text-[#1B1917]">#{s.name}</span>
                    <span className="font-mono text-[12px] text-[#57524C]">{s.pct}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F0ECE6] overflow-hidden">
                    <div className="h-full rounded-full bg-[#8FD1A2] transition-all" style={{ width: `${s.pct}%` }} />
                  </div>
                  <p className="text-[12px] text-[#57524C]">{s.completed} of {s.total} shipped</p>
                </button>
              ))}
            </div>
          )}

          {/* Deliverables List */}
          {filteredTasks.length > 0 && (
            <div className="space-y-2.5">
              {filteredTasks.map((t) => {
                const isDone = t.status === "completed";
                return (
                  <div key={t.id} className="rounded-[22px] bg-white px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className={cn("text-[15px] font-semibold truncate", isDone ? "text-[#57524C] line-through" : "text-[#1B1917]")}>
                        {t.title}
                      </p>
                      <p className="text-[12.5px] text-[#57524C] mt-0.5">#{t.projectTag || "General"}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playCompleteChime();
                        updateTaskMutation.mutate({
                          id: t.id,
                          updates: { status: isDone ? "todo" : "completed", completedAt: isDone ? undefined : new Date().toISOString() },
                        });
                      }}
                      className={cn(
                        "size-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer",
                        isDone ? "bg-[#1B1917] text-white" : "border border-[#1B1917]/25"
                      )}
                    >
                      {isDone && <Check className="size-4" />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TasksProjectsPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)]" />}>
      <ProjectsPageContent />
    </Suspense>
  );
}

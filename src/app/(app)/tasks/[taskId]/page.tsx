"use client";

import { useState, useEffect, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronDown,
  Check,
  Plus,
  Trash2,
  RotateCcw,
} from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import {
  useTasks,
  useUpdateTask,
  useDeleteTask,
  useToggleSubtask,
} from "@/lib/queries/tasks";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import type { TaskItem } from "@/types";

const PRIORITIES: { id: TaskItem["priority"]; label: string; dot: string }[] = [
  { id: "p1", label: "P1 · Urgent", dot: "bg-[#F2A79A]" },
  { id: "p2", label: "P2 · High", dot: "bg-[#E6BA62]" },
  { id: "p3", label: "P3 · Medium", dot: "bg-[#F3D87B]" },
  { id: "p4", label: "P4 · Low", dot: "bg-[#67C7E4]" },
];

const STAGES: { id: TaskItem["status"]; label: string }[] = [
  { id: "todo", label: "To Do" },
  { id: "in_progress", label: "Doing" },
  { id: "review", label: "Review" },
  { id: "completed", label: "Done" },
];

const TAGS = ["Dev", "Work", "Study", "Personal", "Health", "Life"];

function TaskDetailPageContent() {
  const params = useParams<{ taskId: string }>();
  const router = useRouter();
  const { data: tasks = [], isLoading } = useTasks();
  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();
  const toggleSubtaskMutation = useToggleSubtask();

  const task = tasks.find((t) => t.id === params.taskId);
  const todayStr = new Date().toISOString().split("T")[0];

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<TaskItem["status"]>("todo");
  const [priority, setPriority] = useState<TaskItem["priority"]>("p2");
  const [dueDate, setDueDate] = useState("");
  const [projectTag, setProjectTag] = useState("Dev");
  const [newStep, setNewStep] = useState("");
  const [initialized, setInitialized] = useState(false);
  const [openSheet, setOpenSheet] = useState<"stage" | "priority" | "due" | "tag" | null>(null);

  useEffect(() => {
    if (!task || initialized) return;
    setTitle(task.title);
    setNotes(task.description || "");
    setStatus(task.status);
    setPriority(task.priority);
    setDueDate(task.dueDate || "");
    setProjectTag(task.projectTag || "Dev");
    setInitialized(true);
  }, [task, initialized]);

  if (!isLoading && !task) {
    return (
      <div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)] text-[#1B1917] flex flex-col items-center justify-center px-5 text-center gap-4">
        <h1 className="font-heading text-[40px] leading-none">Task not found</h1>
        <button
          type="button"
          onClick={() => router.push("/tasks")}
          className="h-11 px-6 rounded-full bg-[#1B1917] text-white text-[14px] font-semibold cursor-pointer"
        >
          Back to Tasks
        </button>
      </div>
    );
  }

  const activePrio = PRIORITIES.find((p) => p.id === priority) || PRIORITIES[1];
  const activeStage = STAGES.find((s) => s.id === status) || STAGES[0];
  const dueLabel =
    dueDate === todayStr
      ? "Today"
      : dueDate
      ? new Date(dueDate + "T00:00:00").toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
      : "No date";
  const isDone = status === "completed";

  const handleSave = async () => {
    if (!task || !title.trim()) return;
    soundFX.playCompleteChime();
    try {
      await updateTaskMutation.mutateAsync({
        id: task.id,
        updates: {
          title: title.trim(),
          description: notes.trim(),
          status,
          priority,
          projectTag,
          dueDate: dueDate || undefined,
          ...(status === "completed" && !task.completedAt
            ? { completedAt: new Date().toISOString() }
            : {}),
        },
      });
      strobiToast.tasks("Saved");
      router.back();
    } catch {
      strobiToast.error("Couldn't save changes");
    }
  };

  const addStep = () => {
    if (!task || !newStep.trim()) return;
    soundFX.playPop();
    const next = [
      ...(task.subtasks || []),
      { id: `sub_${Date.now()}`, title: newStep.trim(), completed: false },
    ];
    updateTaskMutation.mutate({ id: task.id, updates: { subtasks: next } });
    setNewStep("");
  };

  const handleDelete = () => {
    if (!task) return;
    soundFX.playPop();
    deleteTaskMutation.mutate(task.id);
    strobiToast.tasks("Task deleted");
    router.push("/tasks");
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[560px] px-5 pt-4 space-y-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.back();
            }}
            aria-label="Go back"
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Delete task"
              onClick={handleDelete}
              className="size-11 rounded-full bg-white flex items-center justify-center text-[#B42318] shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
            >
              <Trash2 className="size-4.5" />
            </button>
            <button
              type="button"
              disabled={!title.trim() || updateTaskMutation.isPending}
              onClick={handleSave}
              className="h-11 px-5 rounded-full bg-[#1B1917] text-white text-[14.5px] font-semibold active:scale-95 transition-transform cursor-pointer disabled:opacity-40"
            >
              Save
            </button>
          </div>
        </header>

        {/* Inline Display Title */}
        <section className="pt-1">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task name"
            className={cn(
              "w-full bg-transparent font-heading text-[30px] sm:text-[46px] leading-[1.05] tracking-[-0.02em] outline-none",
              isDone ? "text-[#1B1917]/50 line-through" : "text-[#1B1917]"
            )}
          />
        </section>

        {/* Optional Note */}
        <section className="space-y-2">
          <label htmlFor="detail-note" className="block text-[15px] font-semibold text-[#1B1917]">
            Note
          </label>
          <input
            id="detail-note"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Quick context (optional)"
            className="w-full h-13 rounded-[18px] bg-white px-4 text-[15px] font-medium text-[#1B1917] placeholder:text-[#8E877E] outline-none shadow-[0_2px_8px_rgba(23,21,19,0.04)]"
          />
        </section>

        {/* Single Grouped White Settings Card */}
        <section className="rounded-[24px] bg-white divide-y divide-[#F0ECE6] shadow-[0_2px_10px_rgba(23,21,19,0.04)] overflow-hidden">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setOpenSheet("stage");
            }}
            className="w-full px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-[#FAF7F2]/60 transition-colors"
          >
            <span className="text-[15.5px] font-medium text-[#1B1917]">Stage</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2EEE8] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#1B1917]">
              <span>{activeStage.label}</span>
              <ChevronDown className="size-3.5 stroke-[2.4]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setOpenSheet("priority");
            }}
            className="w-full px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-[#FAF7F2]/60 transition-colors"
          >
            <span className="text-[15.5px] font-medium text-[#1B1917]">Priority</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#F2EEE8] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#1B1917]">
              <span className={cn("size-2 rounded-full", activePrio.dot)} />
              <span>{activePrio.label}</span>
              <ChevronDown className="size-3.5 stroke-[2.4]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setOpenSheet("due");
            }}
            className="w-full px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-[#FAF7F2]/60 transition-colors"
          >
            <span className="text-[15.5px] font-medium text-[#1B1917]">Due</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2EEE8] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#1B1917]">
              <span>{dueLabel}</span>
              <ChevronDown className="size-3.5 stroke-[2.4]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setOpenSheet("tag");
            }}
            className="w-full px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-[#FAF7F2]/60 transition-colors"
          >
            <span className="text-[15.5px] font-medium text-[#1B1917]">Stream</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2EEE8] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#1B1917]">
              <span>#{projectTag}</span>
              <ChevronDown className="size-3.5 stroke-[2.4]" />
            </span>
          </button>
        </section>

        {/* Checklist */}
        <section className="rounded-[24px] bg-white p-4 space-y-2.5 shadow-[0_2px_8px_rgba(23,21,19,0.04)]">
          <div className="flex items-center justify-between px-1">
            <span className="text-[15px] font-semibold text-[#1B1917]">Checklist</span>
            <span className="font-mono text-[12px] text-[#57524C]">
              {(task?.subtasks || []).filter((s) => s.completed).length}/{(task?.subtasks || []).length}
            </span>
          </div>

          {(task?.subtasks || []).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                if (!task) return;
                soundFX.playPop();
                toggleSubtaskMutation.mutate({ taskId: task.id, subtaskId: st.id });
              }}
              className="w-full flex items-center gap-3 rounded-[14px] bg-[#FAF7F2] px-3.5 py-2.5 text-left cursor-pointer"
            >
              <span
                className={cn(
                  "size-5 rounded-full flex items-center justify-center shrink-0",
                  st.completed ? "bg-[#1B1917] text-white" : "border border-[#1B1917]/30"
                )}
              >
                {st.completed && <Check className="size-3 stroke-[3]" />}
              </span>
              <span className={cn("text-[14px] font-medium truncate", st.completed ? "text-[#8E877E] line-through" : "text-[#1B1917]")}>
                {st.title}
              </span>
            </button>
          ))}

          <div className="flex gap-2">
            <input
              type="text"
              value={newStep}
              onChange={(e) => setNewStep(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addStep();
                }
              }}
              placeholder="Add a step…"
              className="flex-1 h-10 rounded-full bg-[#F7F4EF] px-4 text-[14px] font-medium text-[#1B1917] outline-none"
            />
            <button
              type="button"
              onClick={addStep}
              disabled={!newStep.trim()}
              className="h-10 px-4 rounded-full bg-[#1B1917] text-white text-[13px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Add</span>
            </button>
          </div>
        </section>

        {/* Primary Toggle */}
        <button
          type="button"
          onClick={() => {
            if (!task) return;
            const nextStatus = isDone ? "todo" : "completed";
            setStatus(nextStatus);
            soundFX.playCompleteChime();
            updateTaskMutation.mutate({
              id: task.id,
              updates: {
                status: nextStatus,
                completedAt: nextStatus === "completed" ? new Date().toISOString() : undefined,
              },
            });
          }}
          className="w-full h-13 rounded-full bg-white text-[#1B1917] text-[15px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isDone ? <RotateCcw className="size-4.5" /> : <Check className="size-4.5 stroke-[2.5]" />}
          <span>{isDone ? "Reopen task" : "Mark completed"}</span>
        </button>
      </div>

      {/* Stage Sheet */}
      <BottomSheet open={openSheet === "stage"} onOpenChange={(o) => !o && setOpenSheet(null)} title="Stage">
        <div className="divide-y divide-[#F0ECE6] py-1">
          {STAGES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setStatus(s.id);
                setOpenSheet(null);
              }}
              className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[15px] font-medium text-[#1B1917]">{s.label}</span>
              {status === s.id && <Check className="size-4 text-[#1B1917] stroke-[2.6]" />}
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* Priority Sheet */}
      <BottomSheet open={openSheet === "priority"} onOpenChange={(o) => !o && setOpenSheet(null)} title="Priority">
        <div className="divide-y divide-[#F0ECE6] py-1">
          {PRIORITIES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setPriority(p.id);
                setOpenSheet(null);
              }}
              className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[#1B1917]">
                <span className={cn("size-3 rounded-full", p.dot)} />
                <span>{p.label}</span>
              </span>
              {priority === p.id && <Check className="size-4 text-[#1B1917] stroke-[2.6]" />}
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* Due Date Sheet */}
      <BottomSheet open={openSheet === "due"} onOpenChange={(o) => !o && setOpenSheet(null)} title="Due date">
        <div className="space-y-3 py-1">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setDueDate(todayStr);
                setOpenSheet(null);
              }}
              className={cn(
                "h-11 rounded-full text-[14px] font-semibold cursor-pointer",
                dueDate === todayStr ? "bg-[#1B1917] text-white" : "bg-[#F2EEE8] text-[#1B1917]"
              )}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                const tom = new Date(Date.now() + 86400000).toISOString().split("T")[0];
                setDueDate(tom);
                setOpenSheet(null);
              }}
              className="h-11 rounded-full bg-[#F2EEE8] text-[#1B1917] text-[14px] font-semibold cursor-pointer"
            >
              Tomorrow
            </button>
          </div>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 text-[15px] font-medium text-[#1B1917] outline-none"
          />
          <button
            type="button"
            onClick={() => setOpenSheet(null)}
            className="w-full h-11 rounded-full bg-[#1B1917] text-white text-[14px] font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </BottomSheet>

      {/* Stream Tag Sheet */}
      <BottomSheet open={openSheet === "tag"} onOpenChange={(o) => !o && setOpenSheet(null)} title="Stream tag">
        <div className="divide-y divide-[#F0ECE6] py-1">
          {TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setProjectTag(tag);
                setOpenSheet(null);
              }}
              className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[15px] font-medium text-[#1B1917]">#{tag}</span>
              {projectTag === tag && <Check className="size-4 text-[#1B1917] stroke-[2.6]" />}
            </button>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}

export default function TaskDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)]" />}>
      <TaskDetailPageContent />
    </Suspense>
  );
}

"use client";

import { useState, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { X, ChevronDown, Check, Plus, Trash2, Sparkles } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import { useCreateTask } from "@/lib/queries/tasks";
import { parseTaskIntent } from "@/lib/nlp/smart-intent-parser";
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

const TAGS = ["Dev", "Work", "Study", "Personal", "Health", "Life"];

function NewTaskPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const createTaskMutation = useCreateTask();

  const todayStr = new Date().toISOString().split("T")[0];

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [priority, setPriority] = useState<TaskItem["priority"]>(
    (searchParams.get("priority") as TaskItem["priority"]) || "p2"
  );
  const [dueDate, setDueDate] = useState(todayStr);
  const [projectTag, setProjectTag] = useState(searchParams.get("tag") || "Dev");
  const [subtasks, setSubtasks] = useState<{ id: string; title: string; completed: boolean }[]>([]);
  const [showChecklist, setShowChecklist] = useState(false);
  const [newStep, setNewStep] = useState("");
  const [nlpSnippet, setNlpSnippet] = useState<string | null>(null);

  const [openSheet, setOpenSheet] = useState<"priority" | "due" | "tag" | null>(null);
  const nlpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTitleChange = useCallback(
    (val: string) => {
      setTitle(val);
      if (nlpTimerRef.current) clearTimeout(nlpTimerRef.current);
      nlpTimerRef.current = setTimeout(() => {
        if (val.trim().length < 4) {
          setNlpSnippet(null);
          return;
        }
        const parsed = parseTaskIntent(val);
        let changed = false;
        if (parsed.dueDate) {
          setDueDate(parsed.dueDate);
          changed = true;
        }
        if (parsed.priority && parsed.priority !== priority) {
          setPriority(parsed.priority);
          changed = true;
        }
        if (parsed.projectTag && parsed.projectTag !== projectTag) {
          setProjectTag(parsed.projectTag);
          changed = true;
        }
        setNlpSnippet(changed ? parsed.detectedSnippet || "Auto-filled" : null);
      }, 350);
    },
    [priority, projectTag]
  );

  const dueLabel =
    dueDate === todayStr
      ? "Today"
      : dueDate
      ? new Date(dueDate + "T00:00:00").toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
      : "No date";

  const activePrio = PRIORITIES.find((p) => p.id === priority) || PRIORITIES[1];
  const canSave = title.trim().length > 0 && !createTaskMutation.isPending;

  const addStep = () => {
    const clean = newStep.trim();
    if (!clean) return;
    soundFX.playPop();
    setSubtasks((prev) => [
      ...prev,
      { id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, title: clean, completed: false },
    ]);
    setNewStep("");
  };

  const handleSave = async () => {
    if (!canSave) return;
    soundFX.playCompleteChime();
    try {
      await createTaskMutation.mutateAsync({
        title: title.trim(),
        description: notes.trim(),
        status: (searchParams.get("status") as TaskItem["status"]) || "todo",
        priority,
        dueDate,
        projectTag,
        subtasks,
      });
      router.push("/tasks");
    } catch {
      strobiToast.error("Couldn't save task");
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[560px] px-5 pt-4 space-y-6">
        {/* Top Bar (matches New habit exact) */}
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.back();
            }}
            aria-label="Close"
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <X className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>

          <span className="text-[15.5px] font-medium text-[#1B1917]/75">New task</span>

          <button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className={cn(
              "h-11 px-5 rounded-full text-[14.5px] font-semibold transition-all cursor-pointer",
              canSave
                ? "bg-[#1B1917] text-white active:scale-95"
                : "bg-white/60 text-[#1B1917]/40 cursor-not-allowed"
            )}
          >
            {createTaskMutation.isPending ? "Saving…" : "Save"}
          </button>
        </header>

        {/* Inline Display Title */}
        <section className="space-y-2 pt-2">
          <input
            type="text"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Name it"
            autoFocus
            className="w-full bg-transparent font-heading text-[48px] sm:text-[54px] leading-none tracking-[-0.02em] text-[#1B1917] placeholder:text-[#1B1917]/35 outline-none"
          />
          {nlpSnippet && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[12px] font-medium text-[#1B1917]">
              <Sparkles className="size-3.5 text-[#D97706]" />
              <span>{nlpSnippet}</span>
            </p>
          )}
        </section>

        {/* Optional Notes */}
        <section className="space-y-2">
          <label htmlFor="task-note" className="block text-[15px] font-semibold text-[#1B1917]">
            Note
          </label>
          <input
            id="task-note"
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

        {/* Optional Collapsible Checklist */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold text-[#1B1917]">
              Checklist{subtasks.length > 0 ? ` (${subtasks.length})` : ""}
            </span>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setShowChecklist((v) => !v);
              }}
              className="text-[13px] font-semibold text-[#1B1917]/75 underline underline-offset-4 cursor-pointer"
            >
              {showChecklist ? "Hide" : "+ Add steps"}
            </button>
          </div>

          {showChecklist && (
            <div className="rounded-[24px] bg-white p-4 space-y-2.5 shadow-[0_2px_8px_rgba(23,21,19,0.04)]">
              {subtasks.map((st) => (
                <div key={st.id} className="flex items-center justify-between gap-2 rounded-[14px] bg-[#FAF7F2] px-3.5 py-2">
                  <span className="text-[14px] font-medium text-[#1B1917] truncate">{st.title}</span>
                  <button
                    type="button"
                    aria-label="Remove step"
                    onClick={() => setSubtasks((prev) => prev.filter((x) => x.id !== st.id))}
                    className="size-7 rounded-full text-[#8E877E] hover:text-[#B42318] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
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
            </div>
          )}
        </section>
      </div>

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

export default function NewTaskPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)]" />}>
      <NewTaskPageContent />
    </Suspense>
  );
}

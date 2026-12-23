"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, RotateCcw, Trash2, Check } from "lucide-react";
import { useTasks, useUpdateTask, useDeleteTask } from "@/lib/queries/tasks";
import { soundFX } from "@/components/shared/SoundFX";
import { strobiToast } from "@/lib/utils/toasts";
import { format } from "date-fns";

function ArchivePageContent() {
  const router = useRouter();
  const { data: tasks = [] } = useTasks();
  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();

  const completedTasks = tasks
    .filter((t) => t.status === "completed")
    .sort(
      (a, b) =>
        new Date(b.completedAt || b.createdAt || 0).getTime() -
        new Date(a.completedAt || a.createdAt || 0).getTime()
    );

  const handleRestore = (id: string, title: string) => {
    soundFX.playPop();
    updateTaskMutation.mutate({
      id,
      updates: { status: "todo", completedAt: undefined },
    });
    strobiToast.tasks(`Restored "${title}"`);
  };

  const handleDelete = (id: string, title: string) => {
    soundFX.playPop();
    deleteTaskMutation.mutate(id);
    strobiToast.tasks(`Removed "${title}"`);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[760px] px-5 sm:px-8 pt-4 space-y-6">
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

        <section className="flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <h1 className="font-heading text-[52px] sm:text-[60px] leading-[1.05] tracking-[-0.02em] text-[#1B1917]">
              Archive
            </h1>
            <p className="text-[14px] font-medium text-[#1B1917]/75">
              {completedTasks.length} completed {completedTasks.length === 1 ? "task" : "tasks"}
            </p>
          </div>

          <div className="rotate-6 shrink-0" aria-hidden="true">
            <svg width="82" height="76" viewBox="0 0 86 78" fill="none" className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]">
              <rect x="10" y="14" width="66" height="50" rx="14" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="10" />
              <rect x="12" y="26" width="62" height="36" rx="12" fill="#8FD1A2" stroke="#1B1917" strokeWidth="2.4" />
              <rect x="8" y="14" width="70" height="16" rx="8" fill="#FAF7F2" stroke="#1B1917" strokeWidth="2.4" />
              <rect x="33" y="38" width="20" height="6" rx="3" fill="#1B1917" />
            </svg>
          </div>
        </section>

        {completedTasks.length === 0 ? (
          <div className="rounded-[26px] bg-white p-8 text-center space-y-3">
            <p className="font-heading text-[32px] leading-none text-[#1B1917]">Nothing archived yet</p>
            <p className="text-[14.5px] text-[#57524C]">
              Completed tasks from your queue will automatically land here.
            </p>
            <button
              type="button"
              onClick={() => router.push("/tasks")}
              className="mt-2 h-11 px-6 rounded-full bg-[#1B1917] text-white text-[14px] font-semibold cursor-pointer"
            >
              Back to Tasks
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {completedTasks.map((t) => (
              <div
                key={t.id}
                className="rounded-[22px] bg-white px-4 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="size-8 rounded-full bg-[#E5F7EB] text-[#167A45] flex items-center justify-center shrink-0">
                    <Check className="size-4 stroke-[2.6]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-[#57524C] line-through truncate">{t.title}</p>
                    <p className="text-[12px] text-[#8E877E] mt-0.5">
                      #{t.projectTag || "General"} ·{" "}
                      {t.completedAt ? format(new Date(t.completedAt), "MMM d, h:mm a") : "Completed"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Restore task"
                    onClick={() => handleRestore(t.id, t.title)}
                    className="size-9 rounded-full bg-[#F2EEE8] hover:bg-[#E7E1D8] flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="size-4 text-[#1B1917]" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete task"
                    onClick={() => handleDelete(t.id, t.title)}
                    className="size-9 rounded-full bg-[#FDECEC] hover:bg-[#FBD5D5] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="size-4 text-[#B42318]" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TasksArchivePage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-coral)]" />}>
      <ArchivePageContent />
    </Suspense>
  );
}

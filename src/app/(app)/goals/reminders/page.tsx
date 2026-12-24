"use client";

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Clock, Check, Settings } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import { useHabits, useUpdateHabit } from "@/lib/queries/goals";
import { useTasks, useUpdateTask } from "@/lib/queries/tasks";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

const TIME_SLOTS = [
  { label: "Off", value: "" },
  { label: "Morning · 08:00 AM", value: "08:00 AM" },
  { label: "Noon · 12:00 PM", value: "12:00 PM" },
  { label: "Evening · 07:00 PM", value: "07:00 PM" },
  { label: "Night · 09:30 PM", value: "09:30 PM" },
];

type EditingTarget = {
  kind: "habit" | "task";
  id: string;
  title: string;
  time: string;
};

function RemindersPageContent() {
  const router = useRouter();
  const { data: habits = [] } = useHabits();
  const { data: tasks = [] } = useTasks();
  const updateHabit = useUpdateHabit();
  const updateTask = useUpdateTask();

  const [editing, setEditing] = useState<EditingTarget | null>(null);

  const activeTasks = tasks.filter((t) => t.status !== "completed");

  const handleSetTime = async (time: string) => {
    if (!editing) return;
    soundFX.playCompleteChime();
    try {
      if (editing.kind === "habit") {
        await updateHabit.mutateAsync({ id: editing.id, reminderTime: time });
      } else {
        await updateTask.mutateAsync({ id: editing.id, reminderTime: time || undefined } as any);
      }
      strobiToast.success(time ? `Set for ${time}` : "Reminder off");
      setEditing(null);
    } catch {
      strobiToast.error("Couldn't save reminder");
    }
  };

  const habitCount = habits.filter((h) => h.reminderTime).length;
  const taskCount = activeTasks.filter((t) => (t as { reminderTime?: string }).reminderTime).length;
  const totalActive = habitCount + taskCount;

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-butter)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[680px] px-5 pt-4 space-y-6">
        <header className="flex items-center justify-between">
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
        </header>

        <section className="space-y-1.5">
          <h1 className="font-sans font-extrabold text-[36px] sm:text-[42px] leading-[1.08] tracking-[-0.03em] text-[#1B1917]">
            Reminders
          </h1>
          <p className="text-[14px] font-medium text-[#1B1917]/75">
            {totalActive} active
          </p>
        </section>

        {/* Daily schedule shortcut -> Single source of truth in Settings */}
        <section className="rounded-[24px] bg-white p-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-[#1B1917]">Daily schedule</p>
            <p className="text-[12.5px] text-[#57524C] mt-0.5">
              Habit, money, and summary times live in Settings
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push("/settings?tab=alerts")}
            className="h-9 px-4 rounded-full bg-[#1B1917] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Settings className="size-3.5" />
            <span>Settings</span>
          </button>
        </section>

        {/* Habits List */}
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-semibold text-[#1B1917] px-1">Habits</h2>
          <div className="rounded-[24px] bg-white divide-y divide-[#F0ECE6] overflow-hidden">
            {habits.length === 0 ? (
              <div className="p-5 flex items-center justify-between gap-3">
                <p className="text-[14px] text-[#57524C]">No habits yet</p>
                <button
                  type="button"
                  onClick={() => router.push("/goals/new")}
                  className="h-9 px-4 rounded-full bg-[#1B1917] text-white text-[13px] font-semibold cursor-pointer"
                >
                  Add habit
                </button>
              </div>
            ) : (
              habits.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    setEditing({ kind: "habit", id: h.id, title: h.title, time: h.reminderTime || "" });
                  }}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF7F2]/60 cursor-pointer"
                >
                  <span className="text-[15px] font-medium text-[#1B1917] truncate min-w-0">
                    {h.title}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-semibold shrink-0",
                      h.reminderTime ? "bg-[#1B1917] text-white" : "bg-[#F2EEE8] text-[#57524C]"
                    )}
                  >
                    <Clock className="size-3.5" />
                    <span>{h.reminderTime || "Off"}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Tasks List */}
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-semibold text-[#1B1917] px-1">Tasks</h2>
          <div className="rounded-[24px] bg-white divide-y divide-[#F0ECE6] overflow-hidden">
            {activeTasks.length === 0 ? (
              <div className="p-5 flex items-center justify-between gap-3">
                <p className="text-[14px] text-[#57524C]">No open tasks</p>
                <button
                  type="button"
                  onClick={() => router.push("/tasks/new")}
                  className="h-9 px-4 rounded-full bg-[#1B1917] text-white text-[13px] font-semibold cursor-pointer"
                >
                  Add task
                </button>
              </div>
            ) : (
              activeTasks.map((t) => {
                const reminderTime = (t as { reminderTime?: string }).reminderTime || "";
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      setEditing({ kind: "task", id: t.id, title: t.title, time: reminderTime });
                    }}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF7F2]/60 cursor-pointer"
                  >
                    <span className="text-[15px] font-medium text-[#1B1917] truncate min-w-0">
                      {t.title}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-semibold shrink-0",
                        reminderTime ? "bg-[#1B1917] text-white" : "bg-[#F2EEE8] text-[#57524C]"
                      )}
                    >
                      <Clock className="size-3.5" />
                      <span>{reminderTime || "Off"}</span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Time Picker Bottom Sheet */}
      <BottomSheet
        open={Boolean(editing)}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing?.title || "Reminder time"}
      >
        <div className="divide-y divide-[#F0ECE6] py-1">
          {TIME_SLOTS.map((slot) => (
            <button
              key={slot.label}
              type="button"
              onClick={() => handleSetTime(slot.value)}
              className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[15px] font-medium text-[#1B1917]">{slot.label}</span>
              {editing?.time === slot.value && <Check className="size-4 text-[#1B1917] stroke-[2.5]" />}
            </button>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}

export default function RemindersPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-butter)]" />}>
      <RemindersPageContent />
    </Suspense>
  );
}

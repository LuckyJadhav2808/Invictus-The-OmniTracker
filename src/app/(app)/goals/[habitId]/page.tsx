"use client";

import { use, useState, useMemo, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { format, subDays, eachDayOfInterval, getDay } from "date-fns";
import {
  ChevronLeft,
  MoreHorizontal,
  Plus,
  Check,
  Trash2,
  Pencil,
} from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import {
  useHabits,
  useUpdateHabit,
  useDeleteHabit,
  useStreaks,
  useMonthHabitLogs,
  useToggleHabitLog,
} from "@/lib/queries/goals";
import { ProgressJar } from "@/components/design";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { DeleteConfirmationModal } from "@/components/shared/DeleteConfirmationModal";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

const PASTEL_BY_COLOR: Record<string, string> = {
  amber: "bg-[var(--pastel-gold)]",
  gold: "bg-[var(--pastel-gold)]",
  sky: "bg-[var(--pastel-sky)]",
  blue: "bg-[var(--pastel-sky)]",
  rose: "bg-[var(--pastel-coral)]",
  coral: "bg-[var(--pastel-coral)]",
  emerald: "bg-[var(--pastel-mint)]",
  mint: "bg-[var(--pastel-mint)]",
  purple: "bg-[var(--pastel-lavender)]",
  lavender: "bg-[var(--pastel-lavender)]",
};

const ACCENT_HEX_BY_COLOR: Record<string, string> = {
  amber: "#E6BA62",
  gold: "#E6BA62",
  sky: "#67C7E4",
  blue: "#67C7E4",
  rose: "#F2A79A",
  coral: "#F2A79A",
  emerald: "#8FD1A2",
  mint: "#8FD1A2",
  purple: "#C5B4E3",
  lavender: "#C5B4E3",
};

const HABIT_COLOR_CHOICES = [
  { id: "amber", label: "Gold", hex: "#E6BA62" },
  { id: "sky", label: "Sky", hex: "#67C7E4" },
  { id: "rose", label: "Coral", hex: "#F2A79A" },
  { id: "emerald", label: "Mint", hex: "#8FD1A2" },
  { id: "purple", label: "Lavender", hex: "#C5B4E3" },
] as const;

const WEEKDAY_PILLS = [
  { idx: 0, label: "S" },
  { idx: 1, label: "M" },
  { idx: 2, label: "T" },
  { idx: 3, label: "W" },
  { idx: 4, label: "T" },
  { idx: 5, label: "F" },
  { idx: 6, label: "S" },
] as const;

function HabitDetailContent({ habitId }: { habitId: string }) {
  const router = useRouter();
  const [whyText, setWhyText] = useState("");
  const [editingWhy, setEditingWhy] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editReminder, setEditReminder] = useState("");
  const [editColor, setEditColor] = useState<string>("amber");
  const [editFreqType, setEditFreqType] = useState<"daily" | "customDays">("daily");
  const [editDays, setEditDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

  const { data: habits = [], isLoading } = useHabits();
  const { data: streaks = {} } = useStreaks();
  const updateHabitMutation = useUpdateHabit();
  const deleteHabitMutation = useDeleteHabit();
  const toggleLogMutation = useToggleHabitLog();

  const habit = habits.find((h) => h.id === habitId);
  const streak = streaks[habitId];

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`invictus_habit_why_${habitId}`);
      if (saved) setWhyText(saved);
    } catch {}
  }, [habitId]);

  const saveWhy = (value: string) => {
    const trimmed = value.trim();
    setWhyText(trimmed);
    setEditingWhy(false);
    try {
      if (trimmed) {
        localStorage.setItem(`invictus_habit_why_${habitId}`, trimmed);
      } else {
        localStorage.removeItem(`invictus_habit_why_${habitId}`);
      }
    } catch {}
  };

  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => format(today, "yyyy-MM-dd"), [today]);
  const startDateStr = useMemo(() => format(subDays(today, 29), "yyyy-MM-dd"), [today]);
  const { data: monthLogs = [] } = useMonthHabitLogs(startDateStr, todayStr);

  const days30 = useMemo(
    () => eachDayOfInterval({ start: subDays(today, 29), end: today }),
    [today]
  );

  const isDateRestDay = (date: Date) => {
    if (
      habit?.frequency?.type === "customDays" &&
      Array.isArray(habit.frequency.daysOfWeek) &&
      habit.frequency.daysOfWeek.length > 0
    ) {
      return !habit.frequency.daysOfWeek.includes(getDay(date));
    }
    return false;
  };

  const completedDates = useMemo(() => {
    const set = new Set<string>();
    for (const l of monthLogs) {
      if (l.habitId === habitId && l.completed) {
        set.add(l.date);
      }
    }
    return set;
  }, [monthLogs, habitId]);

  const isTodayDone = completedDates.has(todayStr);
  const timesDone = completedDates.size;

  const completionPct = useMemo(() => {
    const scheduled = days30.filter((d) => !isDateRestDay(d)).length || 1;
    return Math.min(100, Math.round((timesDone / scheduled) * 100));
  }, [days30, timesDone, habit]);

  const colorKey = habit?.color || "amber";
  const shellBg = PASTEL_BY_COLOR[colorKey] || "bg-[var(--pastel-gold)]";
  const accentHex = ACCENT_HEX_BY_COLOR[colorKey] || "#E6BA62";

  if (!isLoading && !habit) {
    return (
      <div className="min-h-[100dvh] w-full bg-[var(--pastel-sky)] text-ink flex flex-col items-center justify-center px-5 text-center gap-4">
        <h1 className="font-heading text-[40px] leading-none">Habit not found</h1>
        <button
          type="button"
          onClick={() => router.push("/goals")}
          className="h-11 px-6 rounded-full bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F7F4EE] dark:text-[#141210] text-[14px] font-semibold cursor-pointer"
        >
          Back to Habits
        </button>
      </div>
    );
  }

  const handleToggleDate = async (dateStr: string, currentlyDone: boolean) => {
    if (!habit) return;
    soundFX.playCompleteChime();
    try {
      await toggleLogMutation.mutateAsync({
        habitId: habit.id,
        date: dateStr,
        completed: !currentlyDone,
      });
    } catch {
      strobiToast.error("Couldn't update habit log");
    }
  };

  const openEditSheet = () => {
    if (!habit) return;
    setEditTitle(habit.title || "");
    setEditReminder(habit.reminderTime || "");
    setEditColor(habit.color || "amber");
    const isCustom = habit.frequency?.type === "customDays";
    setEditFreqType(isCustom ? "customDays" : "daily");
    setEditDays(
      isCustom && Array.isArray(habit.frequency?.daysOfWeek) && habit.frequency.daysOfWeek.length > 0
        ? habit.frequency.daysOfWeek
        : [0, 1, 2, 3, 4, 5, 6]
    );
    setIsOptionsOpen(false);
    setIsEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!habit || !editTitle.trim()) return;
    const targetPerDay = habit.frequency?.targetPerDay || 1;
    const nextFreq =
      editFreqType === "customDays" && editDays.length > 0 && editDays.length < 7
        ? { type: "customDays" as const, targetPerDay, daysOfWeek: [...editDays].sort((a, b) => a - b) }
        : { type: "daily" as const, targetPerDay, daysOfWeek: [0, 1, 2, 3, 4, 5, 6] };
    try {
      await updateHabitMutation.mutateAsync({
        id: habit.id,
        title: editTitle.trim(),
        reminderTime: editReminder.trim() || undefined,
        color: editColor as typeof habit.color,
        frequency: nextFreq,
      });
      setIsEditOpen(false);
      strobiToast.habits("Habit updated");
    } catch {
      strobiToast.error("Couldn't save changes");
    }
  };

  return (
    <div className={cn("min-h-[100dvh] w-full text-ink pb-28 lg:pb-12", shellBg)}>
      <div className="mx-auto w-full max-w-[720px] px-5 pt-4 space-y-5">
        {/* Top Bar */}
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/goals");
            }}
            aria-label="Back to Habits"
            className="size-11 rounded-full bg-surface flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="size-5 text-ink stroke-[2.4]" />
          </button>

          <button
            type="button"
            aria-label="Habit options"
            onClick={() => {
              soundFX.playPop();
              setIsOptionsOpen(true);
            }}
            className="size-11 rounded-full bg-surface flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <MoreHorizontal className="size-5 text-ink stroke-[2.4]" />
          </button>
        </header>

        {/* Hero Heading + Persisted Why Pill */}
        <section className="space-y-2.5">
          <h1 className="font-heading text-[40px] sm:text-[54px] leading-[1.06] tracking-[-0.02em] text-ink">
            {habit?.title || "Habit"}
          </h1>

          {editingWhy ? (
            <input
              type="text"
              autoFocus
              defaultValue={whyText}
              placeholder="Why does this matter to you?"
              onBlur={(e) => saveWhy(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveWhy(e.currentTarget.value);
                if (e.key === "Escape") setEditingWhy(false);
              }}
              className="h-9 w-full max-w-[300px] rounded-full bg-surface px-4 text-[13.5px] font-medium text-ink outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingWhy(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 dark:border-white/35 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 dark:text-[#F7F4EE]/85 hover:text-ink cursor-pointer"
            >
              {!whyText && <Plus className="size-3.5 stroke-[2.2]" />}
              <span>{whyText || "Add your why"}</span>
            </button>
          )}

          <p className="text-[13.5px] font-medium text-[#1B1917]/75 dark:text-[#C4BDB3]">
            {habit?.frequency?.type === "customDays" ? "Custom days" : "Every day"} ·{" "}
            {habit?.reminderTime || "Anytime"}
          </p>
        </section>

        {/* Primary Today Check-In Card */}
        <button
          type="button"
          onClick={() => handleToggleDate(todayStr, isTodayDone)}
          className="w-full rounded-[24px] bg-surface p-4 sm:p-5 flex items-center justify-between gap-4 text-left active:scale-[0.985] transition-transform cursor-pointer"
        >
          <span className="flex items-center gap-3.5 min-w-0">
            <span
              className="size-11 rounded-full flex items-center justify-center shrink-0 transition-colors"
              style={
                isTodayDone
                  ? { backgroundColor: accentHex, color: "#141210" }
                  : undefined
              }
            >
              {isTodayDone ? (
                <Check className="size-5 stroke-[2.8]" />
              ) : (
                <span className="size-11 rounded-full border-2 border-[#1B1917]/25 dark:border-white/30 flex items-center justify-center">
                  <Plus className="size-5 text-ink stroke-[2.4]" />
                </span>
              )}
            </span>
            <span className="min-w-0">
              <span className="block text-[16px] font-semibold text-ink">
                {isTodayDone ? "Done for today" : "Mark today done"}
              </span>
              <span className="block text-[13px] text-[#57524C] dark:text-[#C4BDB3]">
                {format(today, "EEEE, MMM d")}
              </span>
            </span>
          </span>
        </button>

        {/* Stats Bento */}
        <div className="grid grid-cols-2 gap-3.5">
          <div className="rounded-[24px] bg-surface p-5">
            <div className="font-heading text-[40px] sm:text-[44px] leading-none text-ink tabular-nums">
              {timesDone}
            </div>
            <p className="text-[13px] font-medium text-[#57524C] dark:text-[#C4BDB3] mt-1.5">
              times done (30d)
            </p>
          </div>
          <div className="rounded-[24px] bg-surface p-5">
            <div className="font-heading text-[40px] sm:text-[44px] leading-none text-ink tabular-nums">
              {streak?.currentStreak || 0}d
            </div>
            <p className="text-[13px] font-medium text-[#57524C] dark:text-[#C4BDB3] mt-1.5">
              current streak
            </p>
          </div>
        </div>

        {/* 30-Day Interactive Calendar Grid (Mobile-Visible with Day Numbers & Domain Color) */}
        <section className="rounded-[24px] bg-surface p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15.5px] font-semibold text-ink">Last 30 days</h2>
            <span className="text-[12.5px] font-medium text-[#57524C] dark:text-[#C4BDB3]">
              Tap any day to log
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {days30.map((d) => {
              const dStr = format(d, "yyyy-MM-dd");
              const done = completedDates.has(dStr);
              const isToday = dStr === todayStr;
              const isRest = isDateRestDay(d);

              return (
                <button
                  key={dStr}
                  type="button"
                  aria-label={`${format(d, "MMM d")}${done ? ", completed" : isRest ? ", rest day" : ""}`}
                  aria-pressed={done}
                  onClick={() => handleToggleDate(dStr, done)}
                  style={done ? { backgroundColor: accentHex, color: "#141210" } : undefined}
                  className={cn(
                    "aspect-square min-h-[38px] rounded-full flex items-center justify-center text-[13px] font-semibold tabular-nums transition-transform active:scale-90 cursor-pointer",
                    done
                      ? "shadow-[inset_0_0_0_1px_rgba(20,18,16,0.08)]"
                      : isRest
                      ? "bg-[#F5F2EC]/60 dark:bg-[#262421]/50 text-[#A39D94] dark:text-[#7A736A]"
                      : "bg-[#EFECE6] dark:bg-[#262421] text-ink hover:bg-[#E4DFD6] dark:hover:bg-[#312E2A]",
                    isToday && "ring-2 ring-offset-2 ring-[#1B1917] dark:ring-[#F7F4EE] dark:ring-offset-[#1B1A18]"
                  )}
                >
                  {format(d, "d")}
                </button>
              );
            })}
          </div>
        </section>

        {/* 30-Day Progress Jar */}
        <div className="rounded-[24px] bg-surface p-5 flex items-center gap-5">
          <ProgressJar
            filled={timesDone}
            goal={30}
            label={`${timesDone} logged`}
            color={accentHex}
            size="md"
          />
          <div>
            <p className="font-heading text-[32px] leading-none text-ink tabular-nums">
              {completionPct}%
            </p>
            <p className="text-[13px] font-medium text-[#57524C] dark:text-[#C4BDB3] mt-1">
              30-day jar filled
            </p>
          </div>
        </div>
      </div>

      {/* Options Sheet */}
      <BottomSheet open={isOptionsOpen} onOpenChange={setIsOptionsOpen} title={habit?.title || "Options"}>
        <div className="space-y-2.5 py-1">
          <button
            type="button"
            onClick={openEditSheet}
            className="w-full h-12 rounded-full bg-[#EFECE6] dark:bg-[#262421] text-ink text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Pencil className="size-4" />
            <span>Edit habit</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsOptionsOpen(false);
              setIsDeleteOpen(true);
            }}
            className="w-full h-12 rounded-full bg-[#FDECEC] dark:bg-[#3B1E1E] text-[#B42318] dark:text-[#F9A8A8] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trash2 className="size-4" />
            <span>Delete habit</span>
          </button>
        </div>
      </BottomSheet>

      {/* Edit Habit Sheet */}
      <BottomSheet open={isEditOpen} onOpenChange={setIsEditOpen} title="Edit habit">
        <form onSubmit={handleSaveEdit} className="space-y-3.5 py-1">
          <div className="space-y-1.5">
            <label className="text-[12.5px] font-semibold text-[#57524C] dark:text-[#C4BDB3]">
              Name
            </label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Habit name"
              className="w-full h-12 rounded-[16px] bg-[#EFECE6] dark:bg-[#262421] px-4 text-[15px] font-medium text-ink outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12.5px] font-semibold text-[#57524C] dark:text-[#C4BDB3]">
              Reminder time (optional)
            </label>
            <input
              type="text"
              value={editReminder}
              onChange={(e) => setEditReminder(e.target.value)}
              placeholder="08:30 PM"
              className="w-full h-12 rounded-[16px] bg-[#EFECE6] dark:bg-[#262421] px-4 text-[15px] font-medium text-ink outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12.5px] font-semibold text-[#57524C] dark:text-[#C4BDB3]">
              Color
            </label>
            <div className="flex items-center gap-2.5">
              {HABIT_COLOR_CHOICES.map((c) => {
                const active = editColor === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.label}
                    aria-pressed={active}
                    onClick={() => {
                      soundFX.playPop();
                      setEditColor(c.id);
                    }}
                    style={{ backgroundColor: c.hex }}
                    className={cn(
                      "size-9 rounded-full cursor-pointer transition-transform active:scale-90 flex items-center justify-center",
                      active && "ring-2 ring-offset-2 ring-[#1B1917] dark:ring-[#F7F4EE] dark:ring-offset-[#1B1A18]"
                    )}
                  >
                    {active && <Check className="size-4 text-[#141210] stroke-[2.8]" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[12.5px] font-semibold text-[#57524C] dark:text-[#C4BDB3]">
              Schedule
            </label>
            <div className="grid grid-cols-2 p-1 rounded-full bg-[#EFECE6] dark:bg-[#262421] gap-1">
              {(
                [
                  { id: "daily" as const, label: "Every day" },
                  { id: "customDays" as const, label: "Custom days" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    setEditFreqType(opt.id);
                  }}
                  className={cn(
                    "h-9 rounded-full text-[13px] font-semibold transition-colors cursor-pointer",
                    editFreqType === opt.id
                      ? "bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F7F4EE] dark:text-[#141210]"
                      : "text-[#57524C] dark:text-[#C4BDB3]"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {editFreqType === "customDays" && (
              <div className="grid grid-cols-7 gap-1.5 pt-1">
                {WEEKDAY_PILLS.map((d) => {
                  const selected = editDays.includes(d.idx);
                  return (
                    <button
                      key={d.idx}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        soundFX.playPop();
                        setEditDays((prev) =>
                          prev.includes(d.idx)
                            ? prev.length > 1
                              ? prev.filter((x) => x !== d.idx)
                              : prev
                            : [...prev, d.idx]
                        );
                      }}
                      className={cn(
                        "h-9 rounded-full text-[12.5px] font-semibold transition-colors cursor-pointer",
                        selected
                          ? "bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F7F4EE] dark:text-[#141210]"
                          : "bg-[#EFECE6] dark:bg-[#262421] text-[#57524C] dark:text-[#C4BDB3]"
                      )}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!editTitle.trim() || updateHabitMutation.isPending}
            className="w-full h-12 rounded-full bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F7F4EE] dark:text-[#141210] text-[14.5px] font-semibold cursor-pointer disabled:opacity-50"
          >
            Save changes
          </button>
        </form>
      </BottomSheet>

      <DeleteConfirmationModal
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={async () => {
          if (!habit) return;
          await deleteHabitMutation.mutateAsync(habit.id);
          strobiToast.habits(`Removed "${habit.title}"`);
          router.push("/goals");
        }}
        title="Delete Habit"
        description="Are you sure you want to delete this habit?"
      />
    </div>
  );
}

export default function HabitDetailPage({
  params,
}: {
  params: Promise<{ habitId: string }>;
}) {
  const { habitId } = use(params);
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-gold)]" />}>
      <HabitDetailContent habitId={habitId} />
    </Suspense>
  );
}

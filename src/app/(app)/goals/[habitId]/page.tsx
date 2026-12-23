"use client";

import { use, useState, useMemo, Suspense } from "react";
import { useRouter } from "next/navigation";
import { format, subDays, eachDayOfInterval, getDay } from "date-fns";
import {
  ChevronLeft,
  MoreHorizontal,
  Plus,
  Check,
  Trash2,
} from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import {
  useHabits,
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

function HabitDetailContent({ habitId }: { habitId: string }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"today" | "history">("history");
  const [whyText, setWhyText] = useState("");
  const [editingWhy, setEditingWhy] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [backfillDate, setBackfillDate] = useState(format(subDays(new Date(), 1), "yyyy-MM-dd"));
  const [isBackfillOpen, setIsBackfillOpen] = useState(false);

  const { data: habits = [], isLoading } = useHabits();
  const { data: streaks = {} } = useStreaks();
  const deleteHabitMutation = useDeleteHabit();
  const toggleLogMutation = useToggleHabitLog();

  const habit = habits.find((h) => h.id === habitId);
  const streak = streaks[habitId];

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

  const isTodayDone = monthLogs.some(
    (l) => l.habitId === habitId && l.date === todayStr && l.completed
  );

  const timesDone = useMemo(
    () => monthLogs.filter((l) => l.habitId === habitId && l.completed).length,
    [monthLogs, habitId]
  );

  const completionPct = useMemo(() => {
    const scheduled = days30.filter((d) => !isDateRestDay(d)).length || 1;
    return Math.min(100, Math.round((timesDone / scheduled) * 100));
  }, [days30, timesDone, habit]);

  const shellBg = PASTEL_BY_COLOR[habit?.color || "amber"] || "bg-[var(--pastel-gold)]";

  if (!isLoading && !habit) {
    return (
      <div className="min-h-[100dvh] w-full bg-[var(--pastel-sky)] text-[#1B1917] flex flex-col items-center justify-center px-5 text-center gap-4">
        <h1 className="font-heading text-[40px] leading-none">Habit not found</h1>
        <button
          type="button"
          onClick={() => router.push("/goals")}
          className="h-11 px-6 rounded-full bg-[#1B1917] text-white text-[14px] font-semibold cursor-pointer"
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

  return (
    <div className={cn("min-h-[100dvh] w-full text-[#1B1917] pb-28 lg:pb-12", shellBg)}>
      <div className="mx-auto w-full max-w-[720px] px-5 pt-4 space-y-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/goals");
            }}
            aria-label="Back to Habits"
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>

          <button
            type="button"
            aria-label="Habit options"
            onClick={() => {
              soundFX.playPop();
              setIsOptionsOpen(true);
            }}
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <MoreHorizontal className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>
        </header>

        {/* Hero Heading + Why Pill */}
        <section className="space-y-2.5">
          <h1 className="font-heading text-[48px] sm:text-[60px] leading-[0.95] tracking-[-0.02em] text-[#1B1917]">
            {habit?.title || "Habit"}
          </h1>

          {editingWhy ? (
            <input
              type="text"
              autoFocus
              defaultValue={whyText}
              placeholder="Why does this matter to you?"
              onBlur={(e) => {
                setWhyText(e.target.value.trim());
                setEditingWhy(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setWhyText(e.currentTarget.value.trim());
                  setEditingWhy(false);
                }
                if (e.key === "Escape") setEditingWhy(false);
              }}
              className="h-9 w-full max-w-[300px] rounded-full bg-white px-4 text-[13.5px] font-medium text-[#1B1917] outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingWhy(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] cursor-pointer"
            >
              {!whyText && <Plus className="size-3.5 stroke-[2.2]" />}
              <span>{whyText || "Add your why"}</span>
            </button>
          )}

          <p className="text-[13.5px] font-medium text-[#1B1917]/75">
            {habit?.frequency?.type === "customDays" ? "Custom days" : "Every day"} ·{" "}
            {habit?.reminderTime || "Anytime"}
          </p>
        </section>

        {/* Underline Tabs */}
        <nav aria-label="Habit view" className="grid grid-cols-2 border-b border-[#1B1917]/15">
          {(["today", "history"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setActiveTab(tab);
              }}
              className={cn(
                "pb-3 text-center text-[15.5px] font-semibold border-b-2 transition-colors cursor-pointer capitalize",
                activeTab === tab
                  ? "text-[#1B1917] border-[#1B1917]"
                  : "text-[#1B1917]/55 border-transparent"
              )}
            >
              {tab}
            </button>
          ))}
        </nav>

        {activeTab === "today" ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => handleToggleDate(todayStr, isTodayDone)}
              className="w-full rounded-[24px] bg-white p-5 flex items-center justify-between gap-4 text-left active:scale-[0.985] transition-transform cursor-pointer"
            >
              <span className="flex items-center gap-3.5">
                <span
                  className={cn(
                    "size-11 rounded-full flex items-center justify-center shrink-0 transition-colors",
                    isTodayDone
                      ? "bg-[#1B1917] text-white"
                      : "border-2 border-[#1B1917]/25"
                  )}
                >
                  {isTodayDone && <Check className="size-5 stroke-[2.8]" />}
                </span>
                <span>
                  <span className="block text-[16px] font-semibold text-[#1B1917]">
                    {isTodayDone ? "Done for today" : "Mark today done"}
                  </span>
                  <span className="block text-[13px] text-[#57524C]">
                    {format(today, "EEEE, MMM d")}
                  </span>
                </span>
              </span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[16.5px] font-semibold text-[#1B1917]">Recent days</h2>
              <span className="text-[13px] text-[#1B1917]/65">last 30 days</span>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setIsBackfillOpen(true);
              }}
              className="w-full rounded-[24px] bg-white p-5 flex items-center gap-4 text-left active:scale-[0.985] transition-transform cursor-pointer"
            >
              <span className="size-11 rounded-full bg-[#1B1917] text-white flex items-center justify-center shrink-0">
                <Plus className="size-5 stroke-[2.4]" />
              </span>
              <span>
                <span className="block text-[16px] font-semibold text-[#1B1917]">Add a day you did it</span>
                <span className="block text-[13px] text-[#57524C]">Done without the app? It still counts.</span>
              </span>
            </button>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="rounded-[24px] bg-white p-5">
                <div className="font-heading text-[44px] leading-none text-[#1B1917] tabular-nums">
                  {timesDone}
                </div>
                <p className="text-[13px] font-medium text-[#57524C] mt-1.5">times done</p>
              </div>
              <div className="rounded-[24px] bg-white p-5">
                <div className="font-heading text-[44px] leading-none text-[#1B1917] tabular-nums">
                  {streak?.currentStreak || 0}d
                </div>
                <p className="text-[13px] font-medium text-[#57524C] mt-1.5">current streak</p>
              </div>
            </div>

            {/* 30-Day Dots */}
            <div className="rounded-[24px] bg-white p-5 space-y-3">
              <div className="grid grid-cols-10 gap-2">
                {days30.map((d) => {
                  const dStr = format(d, "yyyy-MM-dd");
                  const done = monthLogs.some(
                    (l) => l.habitId === habitId && l.date === dStr && l.completed
                  );
                  return (
                    <button
                      key={dStr}
                      type="button"
                      title={format(d, "MMM d")}
                      onClick={() => handleToggleDate(dStr, done)}
                      className={cn(
                        "aspect-square rounded-full transition-colors cursor-pointer",
                        done ? "bg-[#1B1917]" : "bg-[#EDE9E3] hover:bg-[#DFD9D0]"
                      )}
                    />
                  );
                })}
              </div>
            </div>

            {/* Jars */}
            <div className="rounded-[24px] bg-white p-5 flex items-center gap-5">
              <ProgressJar filled={timesDone} goal={30} label={`${timesDone} logged`} size="md" />
              <div>
                <p className="font-heading text-[32px] leading-none text-[#1B1917] tabular-nums">
                  {completionPct}%
                </p>
                <p className="text-[13px] font-medium text-[#57524C] mt-1">
                  30-day jar filled
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Backfill Sheet */}
      <BottomSheet open={isBackfillOpen} onOpenChange={setIsBackfillOpen} title="Add a day you did it">
        <div className="space-y-3 py-1">
          <input
            type="date"
            max={todayStr}
            value={backfillDate}
            onChange={(e) => setBackfillDate(e.target.value)}
            className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 text-[15px] font-medium text-[#1B1917] outline-none"
          />
          <button
            type="button"
            onClick={async () => {
              await handleToggleDate(backfillDate, false);
              setIsBackfillOpen(false);
              strobiToast.habits("Logged past completion");
            }}
            className="w-full h-12 rounded-full bg-[#1B1917] text-white text-[14.5px] font-semibold cursor-pointer"
          >
            Mark done
          </button>
        </div>
      </BottomSheet>

      {/* Options Sheet */}
      <BottomSheet open={isOptionsOpen} onOpenChange={setIsOptionsOpen} title={habit?.title || "Options"}>
        <div className="space-y-2 py-1">
          <button
            type="button"
            onClick={() => {
              setIsOptionsOpen(false);
              setIsDeleteOpen(true);
            }}
            className="w-full h-12 rounded-full bg-[#FDECEC] text-[#B42318] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trash2 className="size-4" />
            <span>Delete habit</span>
          </button>
        </div>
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

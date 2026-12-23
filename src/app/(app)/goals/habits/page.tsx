"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, MoreHorizontal, Plus, X } from "lucide-react";
import {
  useHabits,
  useAddHabit,
  useDeleteHabit,
  useToggleHabitLog,
  useStreaks,
  useStreakFreeze,
  useHabitLogs,
} from "@/lib/queries/goals";
import { ATOMIC_HABITS_VAULT } from "@/components/goals/HabitChoiceModal";
import { HABIT_TEMPLATE_PACKS } from "@/lib/templates-data";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { soundFX } from "@/components/shared/SoundFX";
import { format } from "date-fns";
import { strobiToast } from "@/lib/utils/toasts";
import { cn } from "@/lib/utils";

const QUICK_PACKS = [
  { id: "morning", label: "Morning Momentum", short: "Morning", items: ["Sunlight 10m", "500ml Water", "Plan Top 3"] },
  { id: "focus", label: "Deep Focus", short: "Focus", items: ["Phone-Free 90m", "Zero-Inbox", "Daily Shutdown"] },
  { id: "evening", label: "Evening Wind-Down", short: "Evening", items: ["Read 20 Pages", "Evening Stretch", "No Screens 10 PM"] },
];

export default function HabitVaultPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"roster" | "presets">("roster");
  const todayStr = format(new Date(), "yyyy-MM-dd");

  const { data: habits = [] } = useHabits();
  const { data: logs = [] } = useHabitLogs(todayStr);
  const { data: streaks = {} } = useStreaks();
  const { data: streakFreeze = { tokensAvailable: 2 } } = useStreakFreeze();
  const addHabitMutation = useAddHabit();
  const deleteHabitMutation = useDeleteHabit();
  const toggleHabitMutation = useToggleHabitLog();

  const [focusText, setFocusText] = useState("");
  const [focusDraft, setFocusDraft] = useState("");
  const [isFocusOpen, setIsFocusOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("invictus_vault_focus");
      if (saved) setFocusText(saved);
    } catch {}
  }, []);

  const isCompletedToday = (habitId: string) =>
    logs.some((l) => l.habitId === habitId && l.completed);

  const handleToggle = (id: string) => {
    const done = isCompletedToday(id);
    soundFX.playPop();
    soundFX.vibrate(14);
    toggleHabitMutation.mutate({ habitId: id, date: todayStr, completed: !done });
  };

  const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    soundFX.playCompleteChime();
    await addHabitMutation.mutateAsync({
      title: newTitle.trim(),
      icon: "Target",
      color: "sky",
      frequency: { type: "daily", targetPerDay: 1 },
      allowGraceSkip: true,
      isGoalStyle: false,
      reminderTime: newTime.trim() || undefined,
    });
    setNewTitle("");
    setNewTime("");
    setIsCreateOpen(false);
    strobiToast.habits("Habit added to your vault!");
  };

  const handleAddQuickPack = (packLabel: string, items: string[]) => {
    soundFX.playCompleteChime();
    items.forEach((title) => {
      addHabitMutation.mutate({
        title,
        icon: "Target",
        color: "sky",
        frequency: { type: "daily", targetPerDay: 1 },
        allowGraceSkip: true,
        isGoalStyle: false,
      });
    });
    strobiToast.habits(`Added '${packLabel}' pack!`);
  };

  const handleSaveFocus = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = focusDraft.trim();
    setFocusText(cleaned);
    try {
      localStorage.setItem("invictus_vault_focus", cleaned);
    } catch {}
    setIsFocusOpen(false);
    soundFX.playPop();
    strobiToast.habits(cleaned ? "Focus saved!" : "Focus cleared");
  };

  const saversCount = streakFreeze?.tokensAvailable ?? 2;

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-sky)] text-[#1B1917] select-none pb-28 lg:pb-12 transition-colors">
      {/* Top Floating Circular Controls */}
      <header className="w-full max-w-[820px] mx-auto px-5 sm:px-8 pt-4 pb-2 flex items-center justify-between gap-3">
        <Link
          href="/goals"
          onClick={() => soundFX.playPop()}
          aria-label="Back to Habits and Health"
          className="size-10 rounded-full bg-white text-[#1B1917] flex items-center justify-center shrink-0 transition-transform active:scale-95"
        >
          <ChevronLeft className="size-5 stroke-[2.2]" />
        </Link>

        <button
          type="button"
          aria-label="Create a habit"
          onClick={() => {
            soundFX.playPop();
            router.push("/goals/new");
          }}
          className="size-10 rounded-full bg-white text-[#1B1917] flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
        >
          <MoreHorizontal className="size-5 stroke-[2.2]" />
        </button>
      </header>

      {/* Main Breathable Content */}
      <main className="w-full max-w-[820px] mx-auto px-5 sm:px-8 py-3 flex flex-col gap-6">
        {/* Hero Header */}
        <section className="flex items-center justify-between gap-5">
          <div className="flex flex-col items-start gap-2.5 min-w-0">
            <h1 className="font-heading text-[48px] sm:text-[54px] leading-[1.05] tracking-[-0.02em] text-[#1B1917]">
              Habit Vault
            </h1>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setFocusDraft(focusText);
                setIsFocusOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] transition-colors cursor-pointer"
            >
              {!focusText && <Plus className="size-3.5 stroke-[2.2]" />}
              <span className="truncate max-w-[220px]">
                {focusText || "Add your focus"}
              </span>
            </button>
            <p className="text-[13.5px] font-medium text-[#1B1917]/75">
              {saversCount} streak {saversCount === 1 ? "saver" : "savers"} available · Local-first
            </p>
          </div>

          {/* Die-Cut Vault Star Sticker */}
          <div className="rotate-6 shrink-0" aria-hidden="true">
            <svg width="84" height="84" viewBox="0 0 72 72" fill="none">
              <path
                d="M36 10L43 24L59 26L47 37L50 53L36 45L22 53L25 37L13 26L29 24L36 10Z"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="6"
                strokeLinejoin="round"
              />
              <path
                d="M36 14L41.8 25.8L54.8 27.7L45.4 36.8L47.6 49.8L36 43.7L24.4 49.8L26.6 36.8L17.2 27.7L30.2 25.8L36 14Z"
                fill="#F9E076"
                stroke="#1B1917"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="31.5" cy="33" r="1.8" fill="#1B1917" />
              <circle cx="40.5" cy="33" r="1.8" fill="#1B1917" />
              <path
                d="M32.5 37.5C34 39.5 38 39.5 39.5 37.5"
                stroke="#1B1917"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </section>

        {/* Clean Underline Tabs */}
        <nav aria-label="Habit vault sections" className="grid grid-cols-2 border-b border-[#1B1917]/15">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setActiveTab("roster");
            }}
            className={cn(
              "pb-3 text-center text-[15.5px] font-semibold border-b-2 transition-colors cursor-pointer",
              activeTab === "roster"
                ? "text-[#1B1917] border-[#1B1917]"
                : "text-[#1B1917]/60 border-transparent hover:text-[#1B1917]"
            )}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setActiveTab("presets");
            }}
            className={cn(
              "pb-3 text-center text-[15.5px] font-semibold border-b-2 transition-colors cursor-pointer",
              activeTab === "presets"
                ? "text-[#1B1917] border-[#1B1917]"
                : "text-[#1B1917]/60 border-transparent hover:text-[#1B1917]"
            )}
          >
            Presets
          </button>
        </nav>

        {/* ==================== TAB 1: ALL / ROSTER ==================== */}
        {activeTab === "roster" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#1B1917]">
                Active roster
              </h2>
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setActiveTab("presets");
                }}
                className="text-[13.5px] font-medium text-[#1B1917]/80 underline decoration-[#1B1917]/30 underline-offset-4 hover:text-[#1B1917] cursor-pointer"
              >
                Browse presets
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                router.push("/goals/new");
              }}
              className="w-full rounded-[24px] bg-white p-5 flex items-center gap-4 text-left transition-transform active:scale-[0.985] cursor-pointer"
            >
              <span className="size-11 rounded-full bg-[#1B1917] text-[#FAF7F2] flex items-center justify-center shrink-0">
                <Plus className="size-5 stroke-[2.4]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold text-[#1B1917] leading-snug">
                  Create a habit
                </span>
                <span className="block text-[13.5px] text-[#57524C]">
                  Start with one tiny daily cue or load a curated starter pack.
                </span>
              </span>
            </button>

            <section aria-label="Vault stats" className="grid grid-cols-2 gap-4">
              <div className="rounded-[24px] bg-white p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px]">
                <p className="font-heading text-[44px] sm:text-[48px] text-[#1B1917] tabular-nums leading-none">
                  {habits.length}
                </p>
                <p className="text-[13px] text-[#57524C]">
                  <span className="sm:hidden">active habits</span>
                  <span className="hidden sm:inline">active habits in roster</span>
                </p>
              </div>
              <div className="rounded-[24px] bg-white p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px]">
                <p className="font-heading text-[44px] sm:text-[48px] text-[#1B1917] tabular-nums leading-none">
                  {saversCount}
                </p>
                <p className="text-[13px] text-[#57524C]">streak savers ready</p>
              </div>
            </section>

            <section className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[17px] font-semibold text-[#1B1917]">
                  Each habit
                </h3>
                <span className="text-[13px] text-[#1B1917]/75">
                  quick starter packs
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {QUICK_PACKS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => handleAddQuickPack(pack.label, pack.items)}
                    className="h-11 rounded-full bg-white text-[#1B1917] text-[13px] font-semibold hover:bg-white/90 active:scale-95 transition-all cursor-pointer"
                  >
                    <span className="sm:hidden">{pack.short}</span>
                    <span className="hidden sm:inline">{pack.label}</span>
                  </button>
                ))}
              </div>

              {habits.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                  {habits.map((habit) => (
                    <div
                      key={habit.id}
                      className="w-full rounded-[20px] bg-white px-4 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[15.5px] font-semibold text-[#1B1917] leading-tight truncate">
                          {habit.title}
                        </p>
                        <p className="text-[12.5px] text-[#57524C] mt-0.5 capitalize truncate">
                          {habit.reminderTime ? `${habit.reminderTime} · ` : ""}
                          {habit.frequency?.type || "daily"}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${habit.title}`}
                        onClick={() => {
                          soundFX.playPop();
                          deleteHabitMutation.mutate(habit.id);
                          strobiToast.habits(`Removed "${habit.title}"`);
                        }}
                        className="size-8 rounded-full bg-[#EFECE6] hover:bg-[#FEE8E8] text-[#57524C] hover:text-[var(--danger)] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      >
                        <X className="size-4 stroke-[2.2]" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ==================== TAB 2: PRESETS ==================== */}
        {activeTab === "presets" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#1B1917]">
                Curated packs
              </h2>
              <span className="text-[13px] text-[#1B1917]/75">
                {HABIT_TEMPLATE_PACKS.length} packs
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {HABIT_TEMPLATE_PACKS.map((pack) => (
                <article
                  key={pack.id}
                  className="rounded-[24px] bg-white p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <p className="text-[16px] font-semibold text-[#1B1917]">
                      {pack.name}
                    </p>
                    <p className="text-[13px] text-[#57524C] mt-1 leading-relaxed">
                      {pack.tagline}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleAddQuickPack(
                        pack.name,
                        pack.items.map((i) => i.title)
                      )
                    }
                    className="w-full h-10 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[13px] font-semibold cursor-pointer active:scale-95"
                  >
                    + Add Pack
                  </button>
                </article>
              ))}
            </div>

            <div className="space-y-3">
              <h3 className="text-[17px] font-semibold text-[#1B1917]">
                Atomic habits library
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ATOMIC_HABITS_VAULT.slice(0, 12).map((preset) => (
                  <div
                    key={preset.id}
                    className="rounded-[20px] bg-white px-4 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[#1B1917] truncate">
                        {preset.title}
                      </p>
                      <p className="text-[12.5px] text-[#57524C] truncate mt-0.5">
                        {preset.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playCompleteChime();
                        addHabitMutation.mutate({
                          title: preset.title,
                          icon: "Target",
                          color: "sky",
                          frequency: { type: "daily", targetPerDay: 1 },
                          allowGraceSkip: true,
                          isGoalStyle: false,
                        });
                        strobiToast.habits(`Added ${preset.title}`);
                      }}
                      className="px-3 py-1.5 rounded-full bg-[#EFECE6] hover:bg-[#1B1917] hover:text-[#FAF7F2] text-[12px] font-semibold text-[#1B1917] shrink-0 transition-colors cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ==================== BOTTOM SHEETS ==================== */}
      <BottomSheet open={isCreateOpen} onOpenChange={setIsCreateOpen} title="Create a habit">
        <form onSubmit={handleCreateHabit} className="space-y-3.5 py-2">
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Habit name (e.g. Read 20 pages)"
            className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
          />
          <input
            type="text"
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            placeholder="Reminder time (optional, e.g. 7:30 AM)"
            className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
          />
          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[15px] font-semibold cursor-pointer active:scale-[0.98]"
          >
            Save habit
          </button>
        </form>
      </BottomSheet>

      <BottomSheet open={isFocusOpen} onOpenChange={setIsFocusOpen} title="Your focus">
        <form onSubmit={handleSaveFocus} className="space-y-3.5 py-2">
          <input
            type="text"
            value={focusDraft}
            onChange={(e) => setFocusDraft(e.target.value)}
            placeholder="e.g. Consistency over perfection"
            className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
          />
          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[15px] font-semibold cursor-pointer active:scale-[0.98]"
          >
            Save
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}

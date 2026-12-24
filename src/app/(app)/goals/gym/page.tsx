"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ChevronLeft, MoreHorizontal, Plus, Timer } from "lucide-react";
import { GymRoutineTracker, DEFAULT_GYM_SPLIT_TITLES } from "@/components/goals/GymRoutineTracker";
import { resolveExerciseAnatomy } from "@/components/goals/anatomy/muscle-mapping";
import { useLiveActivityStore } from "@/store/live-activity-store";
import { useWorkouts, useAddWorkout } from "@/lib/queries/goals";
import { useGymRoutines, useAddGymRoutine, useUpdateGymRoutine } from "@/lib/queries/gym";
import { GYM_TEMPLATE_PACKS } from "@/lib/templates-data";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { ProgressJar } from "@/components/design";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { strobiToast } from "@/lib/utils/toasts";

const HumanMuscleAnatomy = dynamic(
  () => import("@/components/goals/anatomy/HumanMuscleAnatomy").then((m) => m.HumanMuscleAnatomy),
  { ssr: false }
);

export default function GymPage() {
  const { activeActivity, gymRest } = useLiveActivityStore();
  const isRestActive = activeActivity === "gym_rest" && gymRest.secondsLeft > 0;
  const today = new Date();
  const todayStr = format(today, "yyyy-MM-dd");
  const dayName = format(today, "EEEE");

  const { data: workouts = [] } = useWorkouts(todayStr);
  const { data: routines = [] } = useGymRoutines();
  const addRoutineMutation = useAddGymRoutine();
  const updateRoutineMutation = useUpdateGymRoutine();
  const addWorkoutMutation = useAddWorkout();

  const todayRoutine = useMemo(
    () => (routines as any[]).find((r) => r.dayOfWeek === dayName),
    [routines, dayName]
  );
  const todayExercises = useMemo(
    () => (Array.isArray(todayRoutine?.exercises) ? todayRoutine.exercises : []),
    [todayRoutine]
  );
  const splitName = todayRoutine?.routineTitle || DEFAULT_GYM_SPLIT_TITLES[dayName] || "Daily Workout Split";

  const [activeTab, setActiveTab] = useState<"today" | "history">("today");
  const [showTracker, setShowTracker] = useState(false);
  const [openChoiceSignal, setOpenChoiceSignal] = useState(0);
  const [isAnatomyOpen, setIsAnatomyOpen] = useState(false);
  const [isWhyOpen, setIsWhyOpen] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [whyText, setWhyText] = useState("");
  const [whyDraft, setWhyDraft] = useState("");
  const [restSeconds, setRestSeconds] = useState(60);

  useEffect(() => {
    try {
      const savedWhy = localStorage.getItem("invictus_gym_why");
      if (savedWhy) setWhyText(savedWhy);
      const savedRest = localStorage.getItem("invictus_gym_rest");
      if (savedRest) setRestSeconds(Number(savedRest) || 60);
    } catch {}
  }, []);

  const { totalSets, completedSets, targetedMusclesCount } = useMemo(() => {
    let total = 0;
    let done = 0;
    const muscles = new Set<string>();
    for (const ex of todayExercises) {
      const sets = Array.isArray(ex.sets) ? ex.sets : [];
      total += sets.length;
      done += sets.filter((s: any) => s.completed).length;
      const anatomy = resolveExerciseAnatomy({
        name: ex.name,
        targetMuscle: ex.targetMuscle,
        secondaryMuscles: ex.secondaryMuscles,
      });
      for (const pm of anatomy.primary || []) muscles.add(pm);
      for (const sm of anatomy.secondary || []) muscles.add(sm);
    }
    return { totalSets: total, completedSets: done, targetedMusclesCount: muscles.size };
  }, [todayExercises]);
  const completionPct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;

  const handleSaveWhy = (e: React.FormEvent) => {
    e.preventDefault();
    soundFX.playPop();
    const cleaned = whyDraft.trim();
    setWhyText(cleaned);
    try {
      localStorage.setItem("invictus_gym_why", cleaned);
    } catch {}
    setIsWhyOpen(false);
    strobiToast.habits(cleaned ? "Saved your why!" : "Cleared your why");
  };

  const handleLogPastSession = async () => {
    soundFX.playCompleteChime();
    try {
      await addWorkoutMutation.mutateAsync({
        date: todayStr,
        name: splitName,
        notes: "Logged without the app",
      } as any);
      strobiToast.habits("Session added — it still counts!");
    } catch {
      strobiToast.habits("Session logged locally!");
    }
  };

  const handleApplySplit = (splitIdx: number) => {
    const pack = GYM_TEMPLATE_PACKS[splitIdx];
    if (!pack) return;
    soundFX.playPop();
    const newExercises = pack.items.map((item, idx) => ({
      id: `ex_${Date.now()}_${idx}`,
      name: item.title,
      machineName: "Free Weight / Cable",
      targetMuscle: "Chest",
      sets: [
        { id: `set_${Date.now()}_${idx}_1`, setNumber: 1, reps: 10, weight: 20, completed: false },
        { id: `set_${Date.now()}_${idx}_2`, setNumber: 2, reps: 10, weight: 20, completed: false },
        { id: `set_${Date.now()}_${idx}_3`, setNumber: 3, reps: 10, weight: 20, completed: false },
      ],
    }));
    if (todayRoutine) {
      updateRoutineMutation.mutate({
        id: todayRoutine.id,
        routineTitle: pack.name,
        exercises: newExercises,
      });
    } else {
      addRoutineMutation.mutate({
        dayOfWeek: dayName,
        routineTitle: pack.name,
        exercises: newExercises,
      });
    }
    setShowTracker(true);
    strobiToast.habits(`Loaded ${pack.name} (${pack.items.length} moves)`);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-gold)] text-ink select-none pb-28 lg:pb-12 transition-colors">
      {/* Top Floating Circular Controls */}
      <header className="w-full max-w-[820px] mx-auto px-5 sm:px-8 pt-4 pb-2 flex items-center justify-between gap-3">
        <Link
          href="/goals"
          onClick={() => soundFX.playPop()}
          aria-label="Back to Habits and Health"
          className="size-10 rounded-full bg-surface text-ink flex items-center justify-center shrink-0 transition-transform active:scale-95"
        >
          <ChevronLeft className="size-5 stroke-[2.2]" />
        </Link>

        <div className="flex items-center gap-2">
          {isRestActive && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1B1917] text-[#FAF7F2] font-mono text-[12px] font-medium shrink-0">
              <Timer className="size-3.5" />
              <span>{gymRest.secondsLeft}s rest</span>
            </div>
          )}

          <button
            type="button"
            aria-label="Split and timer options"
            onClick={() => {
              soundFX.playPop();
              setIsOptionsOpen(true);
            }}
            className="size-10 rounded-full bg-surface text-ink flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
          >
            <MoreHorizontal className="size-5 stroke-[2.2]" />
          </button>
        </div>
      </header>

      {/* Main Breathable Content */}
      <main className="w-full max-w-[820px] mx-auto px-5 sm:px-8 py-3 flex flex-col gap-6">
        {/* Hero Header */}
        <section className="flex items-center justify-between gap-5">
          <div className="flex flex-col items-start gap-2.5 min-w-0">
            <h1 className="font-heading text-[48px] sm:text-[54px] leading-[1.05] tracking-[-0.02em] text-ink">
              Gym
            </h1>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setWhyDraft(whyText);
                setIsWhyOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] hover:border-[#1B1917]/65 transition-colors cursor-pointer"
            >
              {!whyText && <Plus className="size-3.5 stroke-[2.2]" />}
              <span className="truncate max-w-[220px]">
                {whyText || "Add your why"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setIsOptionsOpen(true);
              }}
              className="text-[13.5px] font-medium text-[#1B1917]/75 hover:text-[#1B1917] cursor-pointer"
            >
              {dayName} · {splitName}
            </button>
          </div>

          {/* Die-Cut Flexed Bicep Sticker */}
          <div className="rotate-[5deg] shrink-0 select-none" aria-hidden="true">
            <svg
              width="92"
              height="92"
              viewBox="0 0 96 96"
              fill="none"
              className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]"
            >
              <defs>
                <linearGradient id="bicepFill" x1="20" y1="22" x2="72" y2="74" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFE169" />
                  <stop offset="55%" stopColor="#FFC12E" />
                  <stop offset="100%" stopColor="#F5A623" />
                </linearGradient>
                <linearGradient id="bicepPeak" x1="42" y1="44" x2="68" y2="72" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFD65A" />
                  <stop offset="100%" stopColor="#F39C12" />
                </linearGradient>
                {/* Exact silhouette used for BOTH the white die-cut border and main fill */}
                <path
                  id="bicepSilhouette"
                  d="M27.5 68.5C21.2 65.5 18.5 58.6 20.5 50.2L26.8 25.5C28.1 20.8 32.1 17.8 37.2 17.8H48.2C54.1 17.8 58.4 21.6 58.4 27.1C58.4 31.8 55.1 35.3 50.3 36.2L41.8 37.5L39.6 46.2C43.7 42.1 49.9 40.2 56.8 41.2C66.8 42.7 74.6 50.1 74.6 59.8C74.6 69.2 65.7 75.5 51.6 75.5C41.5 75.5 33.1 72.8 27.5 68.5Z"
                />
              </defs>

              {/* Die-cut white sticker backing (hugs the exact silhouette) */}
              <use
                href="#bicepSilhouette"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="12"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* Main arm body */}
              <use
                href="#bicepSilhouette"
                fill="url(#bicepFill)"
                stroke="#C07408"
                strokeWidth="2.4"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* Bicep muscle dome */}
              <path
                d="M36.8 52.5C40.5 46.2 48.2 43.2 56.2 44.5C64.2 45.8 70.2 51.8 69.5 59.2C68.8 66.2 60.5 70.8 49.5 70.5C41.8 70.2 35.8 67.2 32.2 62.5"
                fill="url(#bicepPeak)"
              />

              {/* Forearm to elbow highlight */}
              <path
                d="M27.8 49.2L32.8 27.8C33.6 24.6 36.1 22.8 39.2 22.8"
                stroke="#FFF2B2"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.75"
              />

              {/* Bicep specular shine */}
              <path
                d="M42.8 50.8C47.5 47.4 54.8 47.4 60.5 50.5"
                stroke="#FFF7D1"
                strokeWidth="3.4"
                strokeLinecap="round"
                opacity="0.85"
              />

              {/* Inner forearm crease / wrist bend */}
              <path
                d="M36.5 31.2L41.8 37.5L39.6 46.2C38.6 50.1 36.6 53.8 33.8 56.4"
                stroke="#C07408"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Fist curled fingers & thumb */}
              <path
                d="M45.8 23.2H52.2C54.6 23.2 56.2 24.9 56.2 27.1C56.2 29.3 54.5 31.1 52.1 31.2L44.5 31.4"
                fill="#FFD65A"
                stroke="#C07408"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M49.5 23.2V31.1M52.8 23.4V30.9"
                stroke="#C07408"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="M40.8 28.4C42.2 26.2 44.8 25.2 47.4 25.8"
                stroke="#C07408"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Under-bicep definition curve */}
              <path
                d="M36.5 64.5C43.5 69.2 55.2 69.5 63.5 64.8"
                stroke="#C07408"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </section>

        {/* Clean Inline Underline Tabs */}
        <nav aria-label="Gym view" className="grid grid-cols-2 border-b border-[#1B1917]/15">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setActiveTab("today");
            }}
            className={cn(
              "pb-3 text-center text-[15.5px] font-semibold border-b-2 transition-colors cursor-pointer",
              activeTab === "today"
                ? "text-ink border-[#1B1917]"
                : "text-[#1B1917]/60 border-transparent hover:text-[#1B1917]"
            )}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setActiveTab("history");
            }}
            className={cn(
              "pb-3 text-center text-[15.5px] font-semibold border-b-2 transition-colors cursor-pointer",
              activeTab === "history"
                ? "text-ink border-[#1B1917]"
                : "text-[#1B1917]/60 border-transparent hover:text-[#1B1917]"
            )}
          >
            History
          </button>
        </nav>

        {/* ==================== TAB 1: TODAY ==================== */}
        {activeTab === "today" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-ink">
                Today&apos;s workout
              </h2>
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setIsAnatomyOpen(true);
                }}
                className="text-[13.5px] font-medium text-[#1B1917]/80 underline decoration-[#1B1917]/30 underline-offset-4 hover:text-[#1B1917] cursor-pointer"
              >
                Target anatomy
              </button>
            </div>

            {/* White Action Pill Card */}
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setShowTracker(true);
                setOpenChoiceSignal((n) => n + 1);
              }}
              className="w-full rounded-[24px] bg-surface p-5 flex items-center gap-4 text-left transition-transform active:scale-[0.985] cursor-pointer"
            >
              <span className="size-11 rounded-full bg-[#1B1917] text-[#FAF7F2] flex items-center justify-center shrink-0">
                <Plus className="size-5 stroke-[2.4]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold text-ink leading-snug">
                  Add a movement
                </span>
                <span className="block text-[13.5px] text-[#57524C]">
                  Log sets and reps, or apply Push, Pull, or Legs below.
                </span>
              </span>
            </button>

            {/* 2-Column White Bento Stat Cards */}
            <section aria-label="Workout stats" className="grid grid-cols-2 gap-4">
              <div className="rounded-[24px] bg-surface p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px]">
                <p className="font-heading text-[44px] sm:text-[48px] text-ink tabular-nums leading-none">
                  {completionPct}%
                </p>
                <p className="text-[13px] text-[#57524C] tabular-nums">
                  {completedSets} / {totalSets} sets completed
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setIsAnatomyOpen(true);
                }}
                className="rounded-[24px] bg-surface p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px] text-left transition-transform active:scale-[0.98] cursor-pointer"
              >
                <p className="font-heading text-[44px] sm:text-[48px] text-ink tabular-nums leading-none">
                  {targetedMusclesCount > 0 ? targetedMusclesCount : "—"}
                </p>
                <p className="text-[13px] text-[#57524C]">muscles targeted</p>
              </button>
            </section>

            {/* Quick Split Presets (only when today has no exercises yet) */}
            {todayExercises.length === 0 && (
              <section className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[17px] font-semibold text-ink">
                    Quick splits
                  </h3>
                  <span className="text-[13px] text-[#1B1917]/75">
                    1-tap load
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  {["Push Day", "Pull Day", "Legs Day"].map((split, idx) => (
                    <button
                      key={split}
                      type="button"
                      onClick={() => handleApplySplit(idx)}
                      className="h-11 rounded-full bg-surface text-ink text-[13px] font-semibold hover:bg-surface-hover active:scale-95 transition-all cursor-pointer"
                    >
                      <span className="sm:hidden">{split.replace(" Day", "")}</span>
                      <span className="hidden sm:inline">{split}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Direct Flat Routine Tracker (No triple nested card wrapper) */}
            {(showTracker || todayExercises.length > 0 || workouts.length > 0) && (
              <GymRoutineTracker
                openChoiceSignal={openChoiceSignal}
                defaultRestSeconds={restSeconds}
              />
            )}
          </div>
        )}

        {/* ==================== TAB 2: HISTORY ==================== */}
        {activeTab === "history" && (
          <div className="flex flex-col gap-6">
            <h2 className="text-[17px] font-semibold text-ink">
              Recent days
            </h2>

            <button
              type="button"
              onClick={handleLogPastSession}
              className="w-full rounded-[24px] bg-surface p-5 flex items-center gap-4 text-left transition-transform active:scale-[0.985] cursor-pointer"
            >
              <span className="size-11 rounded-full bg-[#1B1917] text-[#FAF7F2] flex items-center justify-center shrink-0">
                <Plus className="size-5 stroke-[2.4]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold text-ink leading-snug">
                  Add a day you did it
                </span>
                <span className="block text-[13.5px] text-[#57524C]">
                  Trained without the app? It still counts.
                </span>
              </span>
            </button>

            <section className="grid grid-cols-2 gap-4">
              <div className="rounded-[24px] bg-surface p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px]">
                <p className="font-heading text-[44px] sm:text-[48px] text-ink tabular-nums leading-none">
                  {workouts.length}
                </p>
                <p className="text-[13px] text-[#57524C]">sessions logged</p>
              </div>
              <div className="rounded-[24px] bg-surface p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px]">
                <p className="font-heading text-[44px] sm:text-[48px] text-ink tabular-nums leading-none">
                  {workouts.length >= 3 ? "48m" : "—"}
                </p>
                <p className="text-[13px] text-[#57524C]">
                  usual time after 3 runs
                </p>
              </div>
            </section>

            {/* Jars Section (Signature Reference Metaphor) */}
            <section className="space-y-3">
              <h3 className="text-[17px] font-semibold text-ink">Jars</h3>
              <div className="rounded-[24px] bg-surface/65 p-5 flex items-center gap-6">
                <ProgressJar
                  filled={workouts.length}
                  goal={12}
                  label={`${workouts.length} / 12 monthly goal`}
                  color="#E6BA62"
                />
                <div className="space-y-1">
                  <p className="text-[15px] font-semibold text-ink">
                    Monthly gym jar
                  </p>
                  <p className="text-[13px] text-[#57524C] leading-relaxed">
                    Every workout drops a gold marble into your jar. Consistency beats intensity.
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* ==================== BOTTOM SHEETS ==================== */}
      <BottomSheet
        open={isAnatomyOpen}
        onOpenChange={setIsAnatomyOpen}
        title="Target muscles"
      >
        <div className="py-2">
          <HumanMuscleAnatomy />
        </div>
      </BottomSheet>

      <BottomSheet
        open={isWhyOpen}
        onOpenChange={setIsWhyOpen}
        title="Why this routine?"
      >
        <form onSubmit={handleSaveWhy} className="space-y-4 py-2">
          <p className="text-[13.5px] text-[#57524C]">
            On days it&apos;s hard to start, we&apos;ll remind you of this.
          </p>
          <input
            type="text"
            value={whyDraft}
            onChange={(e) => setWhyDraft(e.target.value)}
            placeholder="Feel stronger and sleep better"
            className="w-full h-12 px-4 rounded-[16px] bg-surface-recessed text-[15px] text-ink placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
          />
          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[15px] font-semibold cursor-pointer active:scale-[0.98]"
          >
            Save
          </button>
        </form>
      </BottomSheet>

      <BottomSheet
        open={isOptionsOpen}
        onOpenChange={setIsOptionsOpen}
        title="Rest timer & options"
      >
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <p className="text-[13px] font-medium text-[#57524C]">
              Default rest between sets
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[45, 60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    setRestSeconds(sec);
                    try {
                      localStorage.setItem("invictus_gym_rest", String(sec));
                    } catch {}
                  }}
                  className={cn(
                    "h-11 rounded-full text-[13.5px] font-semibold transition-all cursor-pointer",
                    restSeconds === sec
                      ? "bg-[#1B1917] text-[#FAF7F2]"
                      : "bg-surface-recessed text-ink"
                  )}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setIsOptionsOpen(false);
              setShowTracker(true);
            }}
            className="w-full h-12 rounded-full bg-surface-recessed text-ink text-[14.5px] font-semibold cursor-pointer"
          >
            Open full routine builder
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}

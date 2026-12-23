"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft, MoreHorizontal, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { useMealPlans, useAddMealPlan, useDeleteMealPlan } from "@/lib/queries/gym";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { format, subDays, eachDayOfInterval } from "date-fns";
import { soundFX } from "@/components/shared/SoundFX";
import { strobiToast } from "@/lib/utils/toasts";
import { cn } from "@/lib/utils";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";

interface MacroTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

const DEFAULT_TARGETS: MacroTargets = {
  calories: 2200,
  protein: 140,
  carbs: 220,
  fat: 65,
};

const QUICK_PRESETS = [
  { name: "Greek Yogurt Bowl", short: "Yogurt · 340", label: "Yogurt Bowl · 340 kcal", calories: 340, protein: 28, carbs: 36, fat: 8 },
  { name: "Grilled Chicken Salad", short: "Salad · 480", label: "Chicken Salad · 480 kcal", calories: 480, protein: 44, carbs: 24, fat: 18 },
];

export default function NutritionPage() {
  const [activeTab, setActiveTab] = useState<"today" | "macros">("today");
  const todayStr = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);

  const { data: allMeals = [] } = useMealPlans();
  const addMealMutation = useAddMealPlan();
  const deleteMealMutation = useDeleteMealPlan();

interface MealPlanEntry {
  id: string;
  date: string;
  name: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}

  const todayMeals = useMemo(
    () => (allMeals as MealPlanEntry[]).filter((m) => m.date === todayStr),
    [allMeals, todayStr]
  );

  // Target State with localStorage persistence
  const [targets, setTargets] = useState<MacroTargets>(DEFAULT_TARGETS);
  const [isTargetOpen, setIsTargetOpen] = useState(false);
  const [isMealModalOpen, setIsMealModalOpen] = useState(false);
  const [isWeeklyOpen, setIsWeeklyOpen] = useState(false);

  const [inputCals, setInputCals] = useState(String(DEFAULT_TARGETS.calories));
  const [inputProtein, setInputProtein] = useState(String(DEFAULT_TARGETS.protein));
  const [inputCarbs, setInputCarbs] = useState(String(DEFAULT_TARGETS.carbs));
  const [inputFat, setInputFat] = useState(String(DEFAULT_TARGETS.fat));

  // New Meal Form State
  const [mealName, setMealName] = useState("");
  const [mealCals, setMealCals] = useState("");
  const [mealProtein, setMealProtein] = useState("");
  const [mealCarbs, setMealCarbs] = useState("");
  const [mealFat, setMealFat] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("invictus_nutrition_targets");
        if (saved) {
          const parsed = JSON.parse(saved);
          setTargets(parsed);
          setInputCals(String(parsed.calories));
          setInputProtein(String(parsed.protein));
          setInputCarbs(String(parsed.carbs));
          setInputFat(String(parsed.fat));
        }
      } catch {}
    }
  }, []);

  const consumedCalories = todayMeals.reduce((sum, m) => sum + Number(m.calories || 0), 0);
  const consumedProtein = todayMeals.reduce((sum, m) => sum + Number(m.protein || 0), 0);
  const consumedCarbs = todayMeals.reduce((sum, m) => sum + Number(m.carbs || 0), 0);
  const consumedFat = todayMeals.reduce((sum, m) => sum + Number(m.fat || 0), 0);
  const caloriesRemaining = Math.max(0, targets.calories - consumedCalories);

  const last7Days = useMemo(() => {
    const end = new Date();
    return eachDayOfInterval({ start: subDays(end, 6), end });
  }, []);

  const weeklyChartData = useMemo(
    () =>
      last7Days.map((day) => {
        const dateStr = format(day, "yyyy-MM-dd");
        const dayMeals = (allMeals as MealPlanEntry[]).filter((m) => m.date === dateStr);
        return {
          day: format(day, "EEE"),
          calories: dayMeals.reduce((sum, m) => sum + Number(m.calories || 0), 0),
        };
      }),
    [last7Days, allMeals]
  );

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    const next: MacroTargets = {
      calories: Number(inputCals) || 2200,
      protein: Number(inputProtein) || 140,
      carbs: Number(inputCarbs) || 220,
      fat: Number(inputFat) || 65,
    };
    setTargets(next);
    try {
      localStorage.setItem("invictus_nutrition_targets", JSON.stringify(next));
    } catch {}
    soundFX.playPop();
    strobiToast.habits("Daily targets saved!");
    setIsTargetOpen(false);
  };

  const handleApplyPreset = (preset: "cutting" | "maintenance" | "bulking") => {
    soundFX.playPop();
    if (preset === "cutting") {
      setInputCals("1800");
      setInputProtein("160");
      setInputCarbs("160");
      setInputFat("50");
    } else if (preset === "bulking") {
      setInputCals("2600");
      setInputProtein("170");
      setInputCarbs("310");
      setInputFat("75");
    } else {
      setInputCals("2200");
      setInputProtein("140");
      setInputCarbs("220");
      setInputFat("65");
    }
  };

  const handleQuickAddMeal = async (preset: (typeof QUICK_PRESETS)[number]) => {
    soundFX.playCompleteChime();
    try {
      await addMealMutation.mutateAsync({
        date: todayStr,
        name: preset.name,
        mealType: "lunch",
        calories: preset.calories,
        protein: preset.protein,
        carbs: preset.carbs,
        fat: preset.fat,
      } as any);
      strobiToast.habits(`Added ${preset.name}!`);
    } catch {
      strobiToast.error("Could not log meal");
    }
  };

  const handleAddCustomMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim()) return;
    soundFX.playCompleteChime();
    try {
      await addMealMutation.mutateAsync({
        date: todayStr,
        name: mealName.trim(),
        mealType: "snack",
        calories: Number(mealCals) || 0,
        protein: Number(mealProtein) || 0,
        carbs: Number(mealCarbs) || 0,
        fat: Number(mealFat) || 0,
      } as any);
      setMealName("");
      setMealCals("");
      setMealProtein("");
      setMealCarbs("");
      setMealFat("");
      setIsMealModalOpen(false);
      strobiToast.habits("Meal logged!");
    } catch {
      strobiToast.error("Could not log meal");
    }
  };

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
          aria-label="Weekly balance and targets"
          onClick={() => {
            soundFX.playPop();
            setIsWeeklyOpen(true);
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
            <h1 className="font-heading text-[48px] sm:text-[54px] leading-[0.95] tracking-[-0.02em] text-[#1B1917]">
              Diet &amp; Meals
            </h1>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setIsTargetOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#1B1917]/40 px-4 py-1.5 text-[13.5px] font-medium text-[#1B1917]/85 hover:text-[#1B1917] hover:border-[#1B1917]/65 transition-colors cursor-pointer"
            >
              <Plus className="size-3.5 stroke-[2.2]" />
              <span>Set daily target</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setIsWeeklyOpen(true);
              }}
              className="text-[13.5px] font-medium text-[#1B1917]/75 hover:text-[#1B1917] cursor-pointer"
            >
              {targets.calories.toLocaleString()} kcal · {targets.protein}g protein
            </button>
          </div>

          {/* Die-Cut Bowl Sticker */}
          <div className="rotate-6 shrink-0" aria-hidden="true">
            <svg width="84" height="84" viewBox="0 0 72 72" fill="none">
              <path
                d="M16 32C16 26 22 20 36 20C50 20 56 26 56 32C58 34 58 39 55 42C52 51 45 56 36 56C27 56 20 51 17 42C14 39 14 34 16 32Z"
                fill="#FFFFFF"
              />
              <path
                d="M20 34H52C52 44 45 51 36 51C27 51 20 44 20 34Z"
                fill="#8FD1A2"
                stroke="#1B1917"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M22 34C22 29 28 26 36 26C44 26 50 29 50 34H22Z"
                fill="#F9E076"
                stroke="#1B1917"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="31" cy="31" r="3" fill="#F2A79A" />
              <circle cx="41" cy="31" r="3" fill="#E6BA62" />
              <path
                d="M44 26L52 17"
                stroke="#1B1917"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </section>

        {/* Clean Underline Tabs */}
        <nav aria-label="Diet view" className="grid grid-cols-2 border-b border-[#1B1917]/15">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setActiveTab("today");
            }}
            className={cn(
              "pb-3 text-center text-[15.5px] font-semibold border-b-2 transition-colors cursor-pointer",
              activeTab === "today"
                ? "text-[#1B1917] border-[#1B1917]"
                : "text-[#1B1917]/60 border-transparent hover:text-[#1B1917]"
            )}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setActiveTab("macros");
            }}
            className={cn(
              "pb-3 text-center text-[15.5px] font-semibold border-b-2 transition-colors cursor-pointer",
              activeTab === "macros"
                ? "text-[#1B1917] border-[#1B1917]"
                : "text-[#1B1917]/60 border-transparent hover:text-[#1B1917]"
            )}
          >
            Macros
          </button>
        </nav>

        {/* ==================== TAB 1: TODAY ==================== */}
        {activeTab === "today" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#1B1917]">
                Today&apos;s fuel
              </h2>
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setIsWeeklyOpen(true);
                }}
                className="text-[13.5px] font-medium text-[#1B1917]/80 underline decoration-[#1B1917]/30 underline-offset-4 hover:text-[#1B1917] cursor-pointer"
              >
                Weekly balance
              </button>
            </div>

            {/* White Action Pill Card */}
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setIsMealModalOpen(true);
              }}
              className="w-full rounded-[24px] bg-white p-5 flex items-center gap-4 text-left transition-transform active:scale-[0.985] cursor-pointer"
            >
              <span className="size-11 rounded-full bg-[#1B1917] text-[#FAF7F2] flex items-center justify-center shrink-0">
                <Plus className="size-5 stroke-[2.4]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold text-[#1B1917] leading-snug">
                  Log a meal
                </span>
                <span className="block text-[13.5px] text-[#57524C]">
                  Track calories and protein, or tap a quick preset below.
                </span>
              </span>
            </button>

            {/* 2-Column White Bento Stat Cards */}
            <section aria-label="Nutrition stats" className="grid grid-cols-2 gap-4">
              <div className="rounded-[24px] bg-white p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px]">
                <p className="font-heading text-[44px] sm:text-[48px] text-[#1B1917] tabular-nums leading-none">
                  {caloriesRemaining}
                </p>
                <p className="text-[13px] text-[#57524C] tabular-nums">
                  {consumedCalories > 0
                    ? `${consumedCalories} / ${targets.calories} kcal`
                    : (
                      <>
                        <span className="sm:hidden">kcal left today</span>
                        <span className="hidden sm:inline">kcal remaining today</span>
                      </>
                    )}
                </p>
              </div>
              <div className="rounded-[24px] bg-white p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px]">
                <p className="font-heading text-[44px] sm:text-[48px] text-[#1B1917] tabular-nums leading-none">
                  {consumedProtein}g
                </p>
                <p className="text-[13px] text-[#57524C] tabular-nums">
                  protein · C {consumedCarbs}g · F {consumedFat}g
                </p>
              </div>
            </section>

            {/* Quick Presets */}
            <section className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[17px] font-semibold text-[#1B1917]">
                  Each meal
                </h3>
                <span className="text-[13px] text-[#1B1917]/75">
                  tap preset to add
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleQuickAddMeal(preset)}
                    className="h-11 rounded-full bg-white text-[#1B1917] text-[13px] font-semibold hover:bg-white/90 active:scale-95 transition-all cursor-pointer"
                  >
                    <span className="sm:hidden">{preset.short}</span>
                    <span className="hidden sm:inline">{preset.label}</span>
                  </button>
                ))}
              </div>

              {todayMeals.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                  {todayMeals.map((meal) => (
                    <div
                      key={meal.id}
                      className="group rounded-[20px] bg-white px-4 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[15.5px] font-semibold text-[#1B1917] truncate">
                          {meal.name}
                        </p>
                        <p className="text-[12.5px] text-[#57524C] tabular-nums mt-0.5">
                          {meal.protein || 0}g P · {meal.carbs || 0}g C · {meal.fat || 0}g F
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[13px] font-medium text-[#1B1917] tabular-nums">
                          {meal.calories} kcal
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${meal.name}`}
                          onClick={() => {
                            soundFX.playPop();
                            deleteMealMutation.mutate(meal.id);
                          }}
                          className="size-7 rounded-full hover:bg-[#FEE8E8] text-[#A39D94] hover:text-[var(--danger)] flex items-center justify-center shrink-0 cursor-pointer transition-colors opacity-60 group-hover:opacity-100"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ==================== TAB 2: MACROS ==================== */}
        {activeTab === "macros" && (
          <div className="flex flex-col gap-6">
            <h2 className="text-[17px] font-semibold text-[#1B1917]">
              Macro targets
            </h2>

            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setIsTargetOpen(true);
              }}
              className="w-full rounded-[24px] bg-white p-5 flex items-center gap-4 text-left transition-transform active:scale-[0.985] cursor-pointer"
            >
              <span className="size-11 rounded-full bg-[#1B1917] text-[#FAF7F2] flex items-center justify-center shrink-0">
                <SlidersHorizontal className="size-5 stroke-[2.2]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold text-[#1B1917] leading-snug">
                  Adjust daily targets
                </span>
                <span className="block text-[13.5px] text-[#57524C]">
                  Customize your daily calorie and protein goals.
                </span>
              </span>
            </button>

            <section className="grid grid-cols-2 gap-4">
              <div className="rounded-[24px] bg-white p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px]">
                <p className="font-heading text-[44px] sm:text-[48px] text-[#1B1917] tabular-nums leading-none">
                  {targets.protein}g
                </p>
                <p className="text-[13px] text-[#57524C]">protein daily goal</p>
              </div>
              <div className="rounded-[24px] bg-white p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px]">
                <p className="font-heading text-[44px] sm:text-[48px] text-[#1B1917] tabular-nums leading-none">
                  {targets.carbs}g
                </p>
                <p className="text-[13px] text-[#57524C]">carbs daily goal</p>
              </div>
              <div className="rounded-[24px] bg-white p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px]">
                <p className="font-heading text-[44px] sm:text-[48px] text-[#1B1917] tabular-nums leading-none">
                  {targets.fat}g
                </p>
                <p className="text-[13px] text-[#57524C]">fat daily goal</p>
              </div>
              <div className="rounded-[24px] bg-white p-5 sm:p-6 flex flex-col justify-between gap-2 min-h-[124px]">
                <p className="font-heading text-[44px] sm:text-[48px] text-[#1B1917] tabular-nums leading-none">
                  {targets.calories}
                </p>
                <p className="text-[13px] text-[#57524C]">daily kcal budget</p>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* ==================== BOTTOM SHEETS ==================== */}
      <BottomSheet
        open={isMealModalOpen}
        onOpenChange={setIsMealModalOpen}
        title="Log a meal"
      >
        <form onSubmit={handleAddCustomMeal} className="space-y-3.5 py-2">
          <input
            type="text"
            required
            value={mealName}
            onChange={(e) => setMealName(e.target.value)}
            placeholder="Meal name (e.g. Paneer Bhurji)"
            className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              required
              min={0}
              value={mealCals}
              onChange={(e) => setMealCals(e.target.value)}
              placeholder="Calories (kcal)"
              className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
            />
            <input
              type="number"
              min={0}
              value={mealProtein}
              onChange={(e) => setMealProtein(e.target.value)}
              placeholder="Protein (g)"
              className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
            />
            <input
              type="number"
              min={0}
              value={mealCarbs}
              onChange={(e) => setMealCarbs(e.target.value)}
              placeholder="Carbs (g)"
              className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
            />
            <input
              type="number"
              min={0}
              value={mealFat}
              onChange={(e) => setMealFat(e.target.value)}
              placeholder="Fat (g)"
              className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
            />
          </div>
          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[15px] font-semibold cursor-pointer active:scale-[0.98]"
          >
            Save meal
          </button>
        </form>
      </BottomSheet>

      <BottomSheet
        open={isTargetOpen}
        onOpenChange={setIsTargetOpen}
        title="Daily targets"
      >
        <form onSubmit={handleSaveTargets} className="space-y-4 py-2">
          <div className="grid grid-cols-3 gap-2">
            {(["cutting", "maintenance", "bulking"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleApplyPreset(p)}
                className="h-10 rounded-full bg-[#EFECE6] hover:bg-[#E4E0D8] text-[13px] font-semibold capitalize text-[#1B1917] cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[12px] font-medium text-[#57524C] px-1">Calories</span>
              <input
                type="number"
                value={inputCals}
                onChange={(e) => setInputCals(e.target.value)}
                className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[12px] font-medium text-[#57524C] px-1">Protein (g)</span>
              <input
                type="number"
                value={inputProtein}
                onChange={(e) => setInputProtein(e.target.value)}
                className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[12px] font-medium text-[#57524C] px-1">Carbs (g)</span>
              <input
                type="number"
                value={inputCarbs}
                onChange={(e) => setInputCarbs(e.target.value)}
                className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[12px] font-medium text-[#57524C] px-1">Fat (g)</span>
              <input
                type="number"
                value={inputFat}
                onChange={(e) => setInputFat(e.target.value)}
                className="w-full h-12 px-4 rounded-[16px] bg-[#EFECE6] text-[15px] text-[#1B1917] focus:outline-none focus:ring-2 focus:ring-[#1B1917]"
              />
            </label>
          </div>
          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[15px] font-semibold cursor-pointer active:scale-[0.98]"
          >
            Save targets
          </button>
        </form>
      </BottomSheet>

      <BottomSheet
        open={isWeeklyOpen}
        onOpenChange={setIsWeeklyOpen}
        title="Weekly balance"
      >
        <div className="h-[220px] w-full py-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyChartData}>
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#57524C" }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: "rgba(27,25,23,0.05)" }}
                contentStyle={{ borderRadius: 14, border: "none", background: "#1B1917", color: "#FAF7F2" }}
              />
              <Bar dataKey="calories" radius={[10, 10, 10, 10]}>
                {weeklyChartData.map((_, idx) => (
                  <Cell key={idx} fill={idx === 6 ? "#1B1917" : "#67C7E4"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </BottomSheet>
    </div>
  );
}

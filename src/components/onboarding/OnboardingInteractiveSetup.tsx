"use client";

import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Wallet,
  Coins,
  Sparkles,
  Edit2,
  Smartphone,
  ShieldCheck,
  Zap,
  Lock,
} from "lucide-react";
import {
  useMascotStore,
  MASCOT_COLOR_THEMES,
  MASCOT_EXPRESSIONS,
  type MascotColorTheme,
  type MascotExpression,
} from "@/store/mascot-store";
import { StrobiCompanion } from "@/components/mascot/StrobiCompanion";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import { isSmsSyncAvailable, SmsBridge } from "@/lib/sms/sms-sync-service";
import { strobiToast } from "@/lib/utils/toasts";

export interface OnboardingSetupData {
  colorTheme: MascotColorTheme;
  expression: MascotExpression;
  selectedHabitIds: string[];
  dailyBudgetLimit: number;
  initialCashBalance: number;
  smsAutoFetchEnabled?: boolean;
}

interface OnboardingInteractiveSetupProps {
  onComplete: (data: OnboardingSetupData) => void;
  onBackToTour: () => void;
  onSkipToLogin: () => void;
}

const STARTER_HABITS = [
  { id: "habit_water", title: "Drink 2.5L Water", category: "health", icon: "💧", xp: 25 },
  { id: "habit_gym", title: "Daily Workout / Gym", category: "fitness", icon: "🏋️", xp: 50 },
  { id: "habit_study", title: "45m Deep Work Focus", category: "study", icon: "🧠", xp: 50 },
  { id: "habit_reading", title: "Read 15 Pages", category: "growth", icon: "📖", xp: 30 },
  { id: "habit_early_rise", title: "7:00 AM Rise & Shine", category: "discipline", icon: "🌅", xp: 35 },
  { id: "habit_nutrition", title: "Track Healthy Nutrition", category: "wellness", icon: "🥗", xp: 30 },
];

const BUDGET_PRESETS = [250, 500, 750, 1200];
const TOTAL_STEPS = 4;

type SetupStep = 0 | 1 | 2 | 3;

export function OnboardingInteractiveSetup({
  onComplete,
  onBackToTour,
  onSkipToLogin,
}: OnboardingInteractiveSetupProps) {
  const [step, setStep] = useState<SetupStep>(0);

  const storeColor = useMascotStore((s) => s.colorTheme);
  const storeExpression = useMascotStore((s) => s.expression);
  const setColorTheme = useMascotStore((s) => s.setColorTheme);
  const setExpression = useMascotStore((s) => s.setExpression);

  const [selectedColor, setSelectedColor] = useState<MascotColorTheme>(
    storeColor || "classic-blue"
  );
  const [selectedExpression, setSelectedExpression] = useState<MascotExpression>(
    storeExpression || "joy"
  );

  const [selectedHabitIds, setSelectedHabitIds] = useState<string[]>([
    "habit_water",
    "habit_study",
  ]);

  const [dailyBudget, setDailyBudget] = useState<number>(500);
  const [cashBalance, setCashBalance] = useState<number>(0);
  const [isEditingCash, setIsEditingCash] = useState(false);

  const [smsAutoFetchEnabled, setSmsAutoFetchEnabled] = useState(true);
  const [isNative, setIsNative] = useState(false);
  const [hasSmsPermission, setHasSmsPermission] = useState<boolean | null>(null);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);

  useEffect(() => {
    isSmsSyncAvailable().then(async (avail) => {
      setIsNative(avail);
      if (avail) {
        try {
          const perm = await SmsBridge.checkPermissions();
          setHasSmsPermission(perm.smsGranted);
        } catch {
          setHasSmsPermission(false);
        }
      }
    });
  }, []);

  const handleSelectColor = (themeKey: MascotColorTheme) => {
    soundFX.playPop();
    setSelectedColor(themeKey);
    setColorTheme(themeKey);
  };

  const handleSelectExpression = (exprId: MascotExpression) => {
    soundFX.playPop();
    setSelectedExpression(exprId);
    setExpression(exprId);
  };

  const handleRequestSmsPermission = async () => {
    soundFX.playPop();
    setIsRequestingPermission(true);
    try {
      const res = await SmsBridge.requestPermissions();
      if (res.smsGranted) {
        soundFX.playCompleteChime();
        setHasSmsPermission(true);
        setSmsAutoFetchEnabled(true);
        strobiToast.money("SMS permission granted!", {
          description: "Invictus can now detect incoming bank payments locally.",
        });
      } else {
        setHasSmsPermission(false);
        strobiToast.today("SMS permission skipped", {
          description: "You can enable it anytime in Settings.",
        });
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Could not request SMS permission.";
      strobiToast.error(message);
    } finally {
      setIsRequestingPermission(false);
    }
  };

  const handleToggleHabit = (id: string) => {
    soundFX.playPop();
    setSelectedHabitIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleNextStep = () => {
    soundFX.playPop();
    if (step < 3) {
      setStep((prev) => (prev + 1) as SetupStep);
    } else {
      setColorTheme(selectedColor);
      setExpression(selectedExpression);
      onComplete({
        colorTheme: selectedColor,
        expression: selectedExpression,
        selectedHabitIds,
        dailyBudgetLimit: dailyBudget,
        initialCashBalance: cashBalance,
        smsAutoFetchEnabled,
      });
    }
  };

  const handlePrevStep = () => {
    soundFX.playPop();
    if (step > 0) {
      setStep((prev) => (prev - 1) as SetupStep);
    } else {
      onBackToTour();
    }
  };

  return (
    <div className="w-full max-w-[460px] mx-auto flex flex-col justify-between min-h-[590px] sm:min-h-[630px] p-5 sm:p-7 bg-[#FAF7F2] dark:bg-[#1B1A18] rounded-[28px] shadow-[0_12px_36px_rgba(27,25,23,0.08)] select-none transition-colors">
      {/* Top Bar: Back, Step Counter & Skip */}
      <div className="space-y-3 pb-3 border-b border-[#ECE7DF] dark:border-white/10">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevStep}
            className="size-9 rounded-full bg-white dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] flex items-center justify-center cursor-pointer transition-transform active:scale-95"
            aria-label="Previous step"
          >
            <ArrowLeft className="size-4 stroke-[2.2]" />
          </button>

          <span className="px-3 py-1 rounded-full bg-white dark:bg-[#262422] font-mono text-[11.5px] font-medium text-[#57524C] dark:text-[#B3ACA2] tabular-nums">
            0{step + 1} / 0{TOTAL_STEPS}
          </span>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              onSkipToLogin();
            }}
            className="px-3 py-1.5 rounded-full bg-[#EFECE6] dark:bg-[#262422] text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6] cursor-pointer transition-transform active:scale-95"
          >
            Skip
          </button>
        </div>

        {/* Segmented Progress Bar */}
        <div className="grid grid-cols-4 gap-1.5 w-full">
          {[0, 1, 2, 3].map((sIndex) => (
            <div
              key={sIndex}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                step >= sIndex
                  ? "bg-[#1B1917] dark:bg-[var(--pastel-mint)]"
                  : "bg-[#E8E2D9] dark:bg-white/10"
              )}
            />
          ))}
        </div>
      </div>

      {/* Step Body */}
      <div className="flex-1 flex flex-col justify-center py-4">
        {/* STEP 1: PICK YOUR STROBI */}
        {step === 0 && (
          <div className="space-y-4">
            <div className="space-y-1 text-center">
              <h2 className="text-[28px] font-heading leading-tight text-[#1B1917] dark:text-[#F4EFE6] tracking-tight">
                Pick Your Strobi
              </h2>
              <p className="text-[13.5px] text-[#57524C] dark:text-[#B3ACA2] leading-relaxed">
                Your companion across Today, Habits, Tasks, and Money.
              </p>
            </div>

            <div className="size-28 sm:size-32 mx-auto flex items-center justify-center rounded-[28px] bg-white dark:bg-[#262422]">
              <StrobiCompanion
                size={88}
                gear="none"
                showGear={false}
                showAura={false}
                colorTheme={selectedColor}
                expression={selectedExpression}
                interactive={false}
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-[#57524C] dark:text-[#B3ACA2] flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-[#D99B26]" />
                <span>Color palette</span>
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {(Object.keys(MASCOT_COLOR_THEMES) as MascotColorTheme[]).map(
                  (themeKey) => {
                    const cfg = MASCOT_COLOR_THEMES[themeKey];
                    const isSelected = selectedColor === themeKey;
                    return (
                      <button
                        key={themeKey}
                        type="button"
                        onClick={() => handleSelectColor(themeKey)}
                        className={cn(
                          "p-2 rounded-[16px] flex flex-col items-center gap-1.5 transition-all cursor-pointer active:scale-95",
                          isSelected
                            ? "bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F4EFE6] dark:text-[#141210]"
                            : "bg-white dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] hover:bg-[#F3EFE8] dark:hover:bg-[#302D2A]"
                        )}
                      >
                        <span
                          className="size-4.5 rounded-full ring-2 ring-white/80"
                          style={{ backgroundColor: cfg.previewColor }}
                        />
                        <span className="text-[10px] font-mono font-medium truncate max-w-full">
                          {cfg.label.split(" ")[0]}
                        </span>
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-[#57524C] dark:text-[#B3ACA2]">
                Mood & expression
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {MASCOT_EXPRESSIONS.map((expr) => {
                  const isSelected = selectedExpression === expr.id;
                  return (
                    <button
                      key={expr.id}
                      type="button"
                      onClick={() => handleSelectExpression(expr.id)}
                      className={cn(
                        "py-2 px-2.5 rounded-[14px] flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95",
                        isSelected
                          ? "bg-[var(--pastel-gold)] text-[#141210] font-semibold"
                          : "bg-white dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] hover:bg-[#F3EFE8] dark:hover:bg-[#302D2A]"
                      )}
                    >
                      <span className="text-[14px]">{expr.emoji}</span>
                      <span className="text-[11px] font-mono font-medium">
                        {expr.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: CHOOSE STARTER HABITS */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-1 text-center">
              <h2 className="text-[28px] font-heading leading-tight text-[#1B1917] dark:text-[#F4EFE6] tracking-tight">
                Choose Starter Habits
              </h2>
              <p className="text-[13.5px] text-[#57524C] dark:text-[#B3ACA2]">
                Pick a few core habits to start. You can tweak or add more anytime.
              </p>
            </div>

            <div className="space-y-2 max-h-[320px] overflow-y-auto no-scrollbar pr-0.5">
              {STARTER_HABITS.map((habit) => {
                const isSelected = selectedHabitIds.includes(habit.id);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => handleToggleHabit(habit.id)}
                    className={cn(
                      "w-full p-3.5 rounded-[20px] flex items-center justify-between gap-3 transition-all cursor-pointer text-left active:scale-[0.99]",
                      isSelected
                        ? "bg-white dark:bg-[#262422] ring-2 ring-[#1B1917] dark:ring-[var(--pastel-mint)]"
                        : "bg-white/75 dark:bg-[#262422]/60 hover:bg-white dark:hover:bg-[#262422]"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="size-10 rounded-[14px] bg-[#FAF7F2] dark:bg-[#1B1A18] flex items-center justify-center text-lg shrink-0">
                        {habit.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[#1B1917] dark:text-[#F4EFE6] truncate">
                          {habit.title}
                        </div>
                        <div className="text-[11px] font-mono text-[#57524C] dark:text-[#B3ACA2] uppercase">
                          +{habit.xp} XP · {habit.category}
                        </div>
                      </div>
                    </div>

                    <div
                      className={cn(
                        "size-6 rounded-full flex items-center justify-center shrink-0 transition-colors",
                        isSelected
                          ? "bg-[var(--pastel-mint)] text-[#141210]"
                          : "bg-[#EFECE6] dark:bg-white/10"
                      )}
                    >
                      {isSelected && <Check className="size-3.5 stroke-[3]" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="text-center font-mono text-[11.5px] text-[#57524C] dark:text-[#B3ACA2]">
              {selectedHabitIds.length} habit{selectedHabitIds.length === 1 ? "" : "s"} selected
            </p>
          </div>
        )}

        {/* STEP 3: FINANCIAL PACE & CASH */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="space-y-1 text-center">
              <h2 className="text-[28px] font-heading leading-tight text-[#1B1917] dark:text-[#F4EFE6] tracking-tight">
                Set Safe Daily Pace
              </h2>
              <p className="text-[13.5px] text-[#57524C] dark:text-[#B3ACA2]">
                Optional. Calibrate your daily spend target so the month stays calm.
              </p>
            </div>

            <div className="p-4 rounded-[22px] bg-white dark:bg-[#262422] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-medium uppercase text-[#57524C] dark:text-[#B3ACA2] flex items-center gap-1.5">
                  <Wallet className="size-3.5 text-[#2F855A]" />
                  <span>Daily spend limit</span>
                </span>
                <span className="text-[22px] font-heading text-[#1B1917] dark:text-[#F4EFE6] tabular-nums">
                  ₹{dailyBudget}{" "}
                  <span className="text-[12px] font-mono font-normal text-[#57524C] dark:text-[#B3ACA2]">
                    / day
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {BUDGET_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      setDailyBudget(preset);
                    }}
                    className={cn(
                      "py-2.5 px-1 rounded-[14px] text-[12.5px] font-mono font-semibold transition-all cursor-pointer text-center active:scale-95 tabular-nums",
                      dailyBudget === preset
                        ? "bg-[#1B1917] text-[#FAF7F2] dark:bg-[var(--pastel-mint)] dark:text-[#141210]"
                        : "bg-[#FAF7F2] dark:bg-[#1B1A18] text-[#1B1917] dark:text-[#F4EFE6] hover:bg-[#EFECE6] dark:hover:bg-white/10"
                    )}
                  >
                    ₹{preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-[22px] bg-white dark:bg-[#262422] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-[14px] bg-[var(--pastel-gold)] text-[#141210] flex items-center justify-center shrink-0">
                    <Coins className="size-4.5" />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-[#1B1917] dark:text-[#F4EFE6]">
                      Cash in Wallet
                    </div>
                    <div className="text-[11px] font-mono text-[#57524C] dark:text-[#B3ACA2]">
                      Physical cash balance
                    </div>
                  </div>
                </div>

                {isEditingCash ? (
                  <input
                    type="number"
                    min={0}
                    value={cashBalance}
                    onChange={(e) =>
                      setCashBalance(Math.max(0, Number(e.target.value) || 0))
                    }
                    onBlur={() => setIsEditingCash(false)}
                    autoFocus
                    className="w-24 px-3 py-1.5 text-right text-[13px] font-mono font-semibold bg-[#FAF7F2] dark:bg-[#1B1A18] text-[#1B1917] dark:text-[#F4EFE6] rounded-[12px] outline-none ring-2 ring-[#1B1917] dark:ring-[var(--pastel-gold)]"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingCash(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF7F2] dark:bg-[#1B1A18] text-[13px] font-mono font-semibold text-[#1B1917] dark:text-[#F4EFE6] hover:bg-[#EFECE6] dark:hover:bg-white/10 cursor-pointer tabular-nums"
                  >
                    <span>₹{cashBalance}</span>
                    <Edit2 className="size-3 text-[#57524C] dark:text-[#B3ACA2]" />
                  </button>
                )}
              </div>
              <p className="text-[11.5px] font-mono text-[#57524C] dark:text-[#B3ACA2] leading-relaxed">
                Starts at ₹0. You can add UPI bank accounts and cards anytime in Money.
              </p>
            </div>
          </div>
        )}

        {/* STEP 4: BANK SMS AUTO-TRACKER */}
        {step === 3 && (
          <div className="space-y-3.5">
            <div className="space-y-1.5 text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--pastel-mint)]/35 text-[#1B1917] dark:text-[#F4EFE6] font-mono text-[10.5px] font-semibold uppercase tracking-wider">
                <Zap className="size-3" />
                <span>On-Device Telemetry</span>
              </div>
              <h2 className="text-[28px] font-heading leading-tight text-[#1B1917] dark:text-[#F4EFE6] tracking-tight">
                Bank SMS Auto-Track
              </h2>
              <p className="text-[13px] text-[#57524C] dark:text-[#B3ACA2] max-w-xs mx-auto leading-relaxed">
                Turn incoming bank alerts into 1-tap ledger entries — parsed locally on your device.
              </p>
            </div>

            <div className="p-4 rounded-[22px] bg-white dark:bg-[#262422] space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-[#F0ECE6] dark:border-white/10">
                <span className="text-[12.5px] font-semibold text-[#1B1917] dark:text-[#F4EFE6]">
                  Sample Bank SMS
                </span>
                <span className="text-[10.5px] font-mono font-medium text-[#2F855A] dark:text-[#8AD4A0] bg-[var(--pastel-mint)]/25 px-2.5 py-0.5 rounded-full">
                  Local NLP
                </span>
              </div>

              <div className="p-3 rounded-[14px] bg-[#FAF7F2] dark:bg-[#1B1A18] font-mono text-[11.5px] text-[#1B1917] dark:text-[#F4EFE6] leading-relaxed">
                <span className="text-[#57524C] dark:text-[#B3ACA2]">HDFC Bank:</span>{" "}
                Paid <span className="font-semibold text-[#B45353] dark:text-[#F2A79A]">₹320.00</span>{" "}
                to <span className="font-semibold">Blue Tokai Coffee</span> thru UPI.
              </div>

              <div className="p-2.5 rounded-[14px] bg-[var(--pastel-gold)]/20 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Smartphone className="size-4 text-[#B7791F] dark:text-[#E8BE65] shrink-0" />
                  <div className="truncate">
                    <div className="text-[12px] font-semibold text-[#1B1917] dark:text-[#F4EFE6] truncate">
                      Spent ₹320 · Blue Tokai
                    </div>
                    <div className="text-[10px] font-mono text-[#57524C] dark:text-[#B3ACA2]">
                      Food & Dining
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F4EFE6] dark:text-[#141210] text-[10px] font-mono font-semibold shrink-0">
                  Import
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="p-2.5 rounded-[14px] bg-white dark:bg-[#262422] flex items-center gap-1.5 text-[#57524C] dark:text-[#B3ACA2]">
                <ShieldCheck className="size-3.5 text-[#2F855A] shrink-0" />
                <span className="truncate">Drops OTPs</span>
              </div>
              <div className="p-2.5 rounded-[14px] bg-white dark:bg-[#262422] flex items-center gap-1.5 text-[#57524C] dark:text-[#B3ACA2]">
                <Lock className="size-3.5 text-[#B7791F] dark:text-[#E8BE65] shrink-0" />
                <span className="truncate">Zero cloud upload</span>
              </div>
            </div>

            <div className="pt-0.5 space-y-2">
              {isNative && hasSmsPermission !== true ? (
                <button
                  type="button"
                  onClick={handleRequestSmsPermission}
                  disabled={isRequestingPermission}
                  className="w-full h-12 rounded-full bg-white dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] font-semibold text-[13px] flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 disabled:opacity-60"
                >
                  <Smartphone className="size-4" />
                  <span>
                    {isRequestingPermission
                      ? "Requesting permission..."
                      : "Grant SMS Permission"}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    setSmsAutoFetchEnabled((prev) => !prev);
                  }}
                  className="w-full flex items-center justify-between p-3.5 rounded-[20px] bg-white dark:bg-[#262422] cursor-pointer transition-colors text-left"
                >
                  <div className="space-y-0.5">
                    <div className="text-[13.5px] font-semibold text-[#1B1917] dark:text-[#F4EFE6]">
                      Auto-Detect Bank SMS
                    </div>
                    <div className="text-[11px] font-mono text-[#57524C] dark:text-[#B3ACA2]">
                      {smsAutoFetchEnabled
                        ? "Active · On-device only"
                        : "Paused · Manual entry only"}
                    </div>
                  </div>
                  <div
                    className={cn(
                      "w-11 h-6 rounded-full p-0.5 transition-colors duration-200 flex items-center shrink-0",
                      smsAutoFetchEnabled
                        ? "bg-[var(--pastel-mint)] justify-end"
                        : "bg-[#E2DCD2] dark:bg-white/15 justify-start"
                    )}
                  >
                    <div className="size-5 rounded-full bg-white shadow-xs" />
                  </div>
                </button>
              )}

              <p className="text-[10.5px] font-mono text-[#57524C] dark:text-[#B3ACA2] text-center">
                Change anytime in Settings → Bank SMS.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom CTA */}
      <div className="pt-3 border-t border-[#ECE7DF] dark:border-white/10">
        <button
          type="button"
          onClick={handleNextStep}
          className="w-full h-14 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[15px] transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{step < 3 ? "Continue" : "Finish Setup & Continue"}</span>
          <ArrowRight className="size-4.5 stroke-[2.2]" />
        </button>
      </div>
    </div>
  );
}

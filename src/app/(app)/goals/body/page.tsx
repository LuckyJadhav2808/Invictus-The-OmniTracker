"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ChevronLeft, Droplet, Check } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import {
  useHealthProfile,
  useUpdateHealthProfile,
  useWaterLog,
  useSetWater,
} from "@/lib/queries/goals";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

const GENDER_OPTIONS = ["Female", "Male", "Non-binary", "Prefer not to say"];

function BodyPageContent() {
  const router = useRouter();
  const today = format(new Date(), "yyyy-MM-dd");
  const { data: profile } = useHealthProfile();
  const updateProfile = useUpdateHealthProfile();
  const { data: waterLog } = useWaterLog(today);
  const setWater = useSetWater();

  const [gender, setGender] = useState("Prefer not to say");
  const [age, setAge] = useState("22");
  const [weightVal, setWeightVal] = useState("70");
  const [unit, setUnit] = useState<"kg" | "lbs">("kg");

  useEffect(() => {
    if (!profile) return;
    if (profile.gender) setGender(profile.gender);
    if (profile.age) setAge(String(profile.age));
    if (profile.weight) {
      const match = String(profile.weight).match(/^([\d.]+)\s*(kg|lbs)?/i);
      if (match) {
        setWeightVal(match[1]);
        if (match[2]?.toLowerCase() === "lbs") setUnit("lbs");
        else setUnit("kg");
      }
    }
  }, [profile]);

  const numericWeight = parseFloat(weightVal) || 0;
  const weightKg = unit === "lbs" ? numericWeight * 0.453592 : numericWeight;
  const suggestedWater = weightKg > 0 ? Math.round((weightKg * 35) / 50) * 50 : 2000;

  const handleSave = async () => {
    soundFX.playCompleteChime();
    try {
      await updateProfile.mutateAsync({
        gender,
        age: parseInt(age, 10) || undefined,
        weight: `${weightVal} ${unit}`,
      } as any);
      strobiToast.habits("Body profile saved");
      router.back();
    } catch {
      strobiToast.error("Couldn't save body profile");
    }
  };

  const handleApplyHydration = async () => {
    soundFX.playSplash();
    try {
      await setWater.mutateAsync({
        date: today,
        amount: waterLog?.amount ?? 0,
        waterGoal: suggestedWater,
      });
      strobiToast.habits(`Water goal updated to ${suggestedWater.toLocaleString()} ml`);
    } catch {
      strobiToast.error("Couldn't update water goal");
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-lavender)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[680px] px-5 pt-4 space-y-6">
        {/* Top Bar */}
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

          <button
            type="button"
            disabled={updateProfile.isPending}
            onClick={handleSave}
            className="h-11 px-5 rounded-full bg-[#1B1917] text-white text-[14.5px] font-semibold active:scale-95 transition-transform cursor-pointer disabled:opacity-50"
          >
            {updateProfile.isPending ? "Saving…" : "Save"}
          </button>
        </header>

        {/* Hero Heading + Die-Cut Heart Sticker */}
        <section className="flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <h1 className="font-heading text-[56px] sm:text-[64px] leading-[0.95] tracking-[-0.02em] text-[#1B1917]">
              Body
            </h1>
            <p className="text-[14px] font-medium text-[#1B1917]/75">
              Weight, age &amp; daily hydration baseline
            </p>
          </div>

          <div className="rotate-6 shrink-0 select-none" aria-hidden="true">
            <svg width="88" height="88" viewBox="0 0 96 96" fill="none" className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]">
              <defs>
                <linearGradient id="heartGrad" x1="22" y1="20" x2="74" y2="80" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFA8C5" />
                  <stop offset="100%" stopColor="#E95D87" />
                </linearGradient>
                <path
                  id="heartSilhouette"
                  d="M48 79C48 79 16 58 16 35.5C16 25.5 23.8 18 33.5 18C40.1 18 45.2 21.6 48 26.8C50.8 21.6 55.9 18 62.5 18C72.2 18 80 25.5 80 35.5C80 58 48 79 48 79Z"
                />
              </defs>
              <use href="#heartSilhouette" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="12" strokeLinejoin="round" />
              <use href="#heartSilhouette" fill="url(#heartGrad)" stroke="#B8325D" strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M27 36C27 30 31.2 25.5 36.5 25.5" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
              <path d="M28 50H38L43 40L50 58L56 46L60 50H68" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </section>

        {/* Gender */}
        <section className="rounded-[24px] bg-white p-5 space-y-3">
          <h2 className="text-[15px] font-semibold text-[#1B1917]">Profile</h2>
          <div className="grid grid-cols-2 gap-2">
            {GENDER_OPTIONS.map((g) => {
              const active = gender === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    setGender(g);
                  }}
                  className={cn(
                    "h-11 rounded-full px-4 text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors",
                    active ? "bg-[#1B1917] text-white" : "bg-[#F4F0FA] text-[#1B1917] hover:bg-[#EAE3F5]"
                  )}
                >
                  {active && <Check className="size-3.5 stroke-[2.6]" />}
                  <span>{g}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Age & Weight */}
        <section className="rounded-[24px] bg-white p-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="body-age" className="text-[14px] font-semibold text-[#1B1917]">
              Age (years)
            </label>
            <input
              id="body-age"
              type="number"
              min={1}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full h-12 rounded-[16px] bg-[#F7F4EF] px-4 text-[16px] font-semibold text-[#1B1917] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="body-weight" className="text-[14px] font-semibold text-[#1B1917]">
              Current weight
            </label>
            <div className="flex gap-2">
              <input
                id="body-weight"
                type="number"
                step="0.1"
                min={1}
                max={500}
                value={weightVal}
                onChange={(e) => setWeightVal(e.target.value)}
                className="flex-1 h-12 rounded-[16px] bg-[#F7F4EF] px-4 text-[16px] font-semibold text-[#1B1917] outline-none"
              />
              <div className="flex rounded-[16px] bg-[#F7F4EF] p-1">
                {(["kg", "lbs"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      setUnit(u);
                    }}
                    className={cn(
                      "px-4 rounded-[12px] text-[13.5px] font-semibold cursor-pointer transition-colors",
                      unit === u ? "bg-[#1B1917] text-white" : "text-[#57524C]"
                    )}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Computed Hydration Baseline */}
        <section className="rounded-[24px] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="size-12 rounded-full bg-[#E3F5FC] flex items-center justify-center shrink-0">
              <Droplet className="size-5 text-[#1E7B9C] stroke-[2.2]" />
            </span>
            <div>
              <p className="text-[13px] font-medium text-[#57524C]">Suggested daily water</p>
              <p className="font-heading text-[32px] leading-none text-[#1B1917] tabular-nums">
                {suggestedWater.toLocaleString()}
                <span className="font-sans text-[14px] font-semibold text-[#57524C] ml-1">ml</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleApplyHydration}
            className="h-11 px-5 rounded-full bg-[#1B1917] text-white text-[13.5px] font-semibold cursor-pointer active:scale-95 transition-transform shrink-0"
          >
            Apply to Water
          </button>
        </section>
      </div>
    </div>
  );
}

export default function BodyPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-lavender)]" />}>
      <BodyPageContent />
    </Suspense>
  );
}

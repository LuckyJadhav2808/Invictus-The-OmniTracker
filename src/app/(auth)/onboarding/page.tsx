"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { OnboardingValueTour } from "@/components/onboarding/OnboardingValueTour";
import {
  OnboardingInteractiveSetup,
  type OnboardingSetupData,
} from "@/components/onboarding/OnboardingInteractiveSetup";
import { StrobiCompanion } from "@/components/mascot/StrobiCompanion";
import { useMascotStore } from "@/store/mascot-store";
import { strobiToast } from "@/lib/utils/toasts";
import { Zap, Lock } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<"tour" | "setup">("tour");
  const storeColor = useMascotStore((s) => s.colorTheme);
  const storeExpr = useMascotStore((s) => s.expression);

  const persistKey = (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Storage may be unavailable in private browsing or restricted WebViews
    }
  };

  const handleStartSetup = () => {
    setPhase("setup");
  };

  const handleBackToTour = () => {
    setPhase("tour");
  };

  const handleSkipToLogin = () => {
    persistKey("invictus_onboarded", "true");
    router.push("/login");
  };

  const handleCompleteSetup = (data: OnboardingSetupData) => {
    persistKey("invictus_onboarded", "true");
    persistKey("invictus_starter_habits", JSON.stringify(data.selectedHabitIds));
    persistKey("invictus_starter_daily_limit", String(data.dailyBudgetLimit));
    persistKey("invictus_starter_cash", String(data.initialCashBalance));
    if (data.smsAutoFetchEnabled !== undefined) {
      persistKey(
        "invictus_sms_auto_fetch_enabled",
        String(data.smsAutoFetchEnabled)
      );
    }

    strobiToast.today("Companion ready!", {
      quip: "Let's save your workspace.",
      expression: "celebrate",
    });
    router.push("/login?tab=signup&from=onboarding");
  };

  if (phase === "tour") {
    return (
      <OnboardingValueTour
        onStartSetup={handleStartSetup}
        onSkipToLogin={handleSkipToLogin}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-mint)] p-4 lg:p-6 flex flex-col lg:flex-row gap-6 items-stretch justify-center">
      {/* Laptop Left Warm Cream Companion Preview */}
      <aside className="hidden lg:flex w-[380px] shrink-0 rounded-[24px] bg-[#FAF7F2] dark:bg-[#1B1A18] p-8 flex-col justify-between gap-6">
        <div className="flex items-center gap-2.5">
          <span className="font-heading text-[22px] tracking-tight text-[#1B1917] dark:text-[#F4EFE6]">
            INVICTUS
          </span>
          <span className="font-mono text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
            Setup
          </span>
        </div>

        <div className="flex flex-col items-center text-center gap-5">
          <div className="size-32 rounded-[32px] bg-white dark:bg-[#262422] flex items-center justify-center shadow-[0_8px_24px_rgba(27,25,23,0.06)]">
            <StrobiCompanion
              size={92}
              gear="none"
              showGear={false}
              showAura={false}
              colorTheme={storeColor}
              expression={storeExpr}
            />
          </div>
          <div className="space-y-2">
            <h2 className="font-heading text-[34px] leading-[1.04] text-[#1B1917] dark:text-[#F4EFE6] text-balance">
              Make it yours.
            </h2>
            <p className="text-[14.5px] text-[#57524C] dark:text-[#B3ACA2] leading-relaxed text-pretty">
              Pick your buddy look, starter habits, and daily spend pace. You can change everything later.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#ECE7DF] dark:border-white/10 flex items-center justify-between font-mono text-[12px] text-[#57524C] dark:text-[#B3ACA2]">
          <span className="inline-flex items-center gap-1.5">
            <Zap className="size-3.5" />
            <span>Offline-first</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-3.5" />
            <span>Private</span>
          </span>
        </div>
      </aside>

      {/* Right / Mobile Setup Flow */}
      <main className="flex-1 flex items-center justify-center">
        <OnboardingInteractiveSetup
          onComplete={handleCompleteSetup}
          onBackToTour={handleBackToTour}
          onSkipToLogin={handleSkipToLogin}
        />
      </main>
    </div>
  );
}

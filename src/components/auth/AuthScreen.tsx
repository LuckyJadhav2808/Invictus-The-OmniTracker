"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Compass,
  ShieldCheck,
  Shield,
  Lock,
  Zap,
  ArrowRight,
  UserPlus,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/components/shared/AuthProvider";
import { soundFX } from "@/components/shared/SoundFX";
import { APP_VERSION_CONFIG } from "@/config/version";
import { cn } from "@/lib/utils";
import { strobiToast } from "@/lib/utils/toasts";
import {
  StrobiCompanion,
  type StrobiState,
} from "@/components/mascot/StrobiCompanion";
import { useMascotStore } from "@/store/mascot-store";

const STROBI_STATES: StrobiState[] = ["idle", "celebrate", "fire"];

const DOMAIN_PILLS = [
  { label: "Today", dot: "bg-[var(--pastel-gold)]" },
  { label: "Habits & Health", dot: "bg-[var(--pastel-sky)]" },
  { label: "Tasks & Projects", dot: "bg-[var(--pastel-coral)]" },
  { label: "Money & Ledger", dot: "bg-[var(--pastel-mint)]" },
];

export interface AuthScreenProps {
  defaultMode?: "login" | "signup";
  tone?: "lavender" | "rose";
}

export function AuthScreen({
  defaultMode = "login",
  tone = "lavender",
}: AuthScreenProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const initialMode: "login" | "signup" =
    tabParam === "signup"
      ? "signup"
      : tabParam === "login"
      ? "login"
      : defaultMode;
  const isFromOnboarding = searchParams.get("from") === "onboarding";

  const { enterGuestMode, login, signup } = useAuth();
  const storeColor = useMascotStore((s) => s.colorTheme);
  const storeExpr = useMascotStore((s) => s.expression);

  const [activeTab, setActiveTab] = useState<"login" | "signup">(initialMode);
  const [strobiIndex, setStrobiIndex] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const isSignup = activeTab === "signup";
  const bgClass =
    tone === "rose"
      ? "bg-[var(--pastel-rose)]"
      : "bg-[var(--pastel-lavender)]";

  const handleCycleStrobi = () => {
    soundFX.playPop();
    soundFX.vibrate(12);
    setStrobiIndex((prev) => (prev + 1) % STROBI_STATES.length);
  };

  const handleTabSwitch = (next: "login" | "signup") => {
    soundFX.playPop();
    setActiveTab(next);
  };

  const handleForgotPassword = () => {
    soundFX.playPop();
    strobiToast.today("Reset hint", {
      description:
        "Use your local vault passphrase, or tap Explore offline to continue without an account.",
    });
  };

  const handleFillDemo = () => {
    soundFX.playPop();
    if (isSignup) setName("Alex Morgan");
    setEmail("alex@invictus.app");
    setPassword("invictus2026");
    strobiToast.today("Demo credentials filled", {
      quip: "Tap Sign in to jump right in.",
    });
  };

  const handleGuestLogin = () => {
    soundFX.playPop();
    enterGuestMode("Guest Explorer");
    strobiToast.today("Welcome, Explorer!", {
      quip: "Offline-first mode unlocked.",
    });
    router.push("/today");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      strobiToast.error("Please provide both email and passphrase.");
      return;
    }

    if (isSignup && !name.trim()) {
      strobiToast.error("Please enter your name to create your vault.");
      return;
    }

    if (isSignup && password.length < 4) {
      strobiToast.error("Passphrase must be at least 4 characters long.");
      return;
    }

    setLoading(true);
    try {
      if (isSignup) {
        const newUser = await signup(email.trim(), password, name.trim());
        strobiToast.today(`Welcome, ${newUser.displayName || "Friend"}!`, {
          quip: "Your workspace is ready.",
          expression: "celebrate",
        });
      } else {
        const loggedUser = await login(email.trim(), password);
        strobiToast.today(
          `Welcome back, ${loggedUser.displayName || "Friend"}!`,
          {
            quip: "Vault unlocked! Ready for today.",
            expression: "celebrate",
          }
        );
      }
      router.push("/today");
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Authentication failed. Please check your details.";
      strobiToast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const renderBrandPill = (compact = false) => (
    <Link
      href="/"
      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white text-[#141210] transition-transform active:scale-95"
    >
      <StrobiCompanion
        size={compact ? 22 : 24}
        gear="none"
        showGear={false}
        showAura={false}
        variant="minimal"
        colorTheme={storeColor}
        expression={storeExpr}
        interactive={false}
      />
      <span
        className={cn(
          "font-heading tracking-tight text-[#141210]",
          compact ? "text-[18px]" : "text-[20px]"
        )}
      >
        INVICTUS
      </span>
      {!compact && (
        <span className="font-mono text-[12px] font-medium text-[#57524C]">
          v{APP_VERSION_CONFIG.version}
        </span>
      )}
    </Link>
  );

  const renderAuthCardBody = (isMobile: boolean) => (
    <>
      <div
        className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#EFECE6] dark:bg-[#262422]"
        role="tablist"
        aria-label="Authentication mode"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isSignup}
          onClick={() => handleTabSwitch("login")}
          className={cn(
            "py-2.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer",
            !isSignup
              ? "bg-white dark:bg-[#1B1A18] text-[#1B1917] dark:text-[#F4EFE6]"
              : "text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6]"
          )}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isSignup}
          onClick={() => handleTabSwitch("signup")}
          className={cn(
            "py-2.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer",
            isSignup
              ? "bg-white dark:bg-[#1B1A18] text-[#1B1917] dark:text-[#F4EFE6]"
              : "text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6]"
          )}
        >
          Create vault
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {isSignup && (
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-[#57524C] dark:text-[#B3ACA2] px-1">
              Full name
            </span>
            <input
              type="text"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Morgan"
              required
              className="w-full h-12 px-4 rounded-[16px] bg-white dark:bg-[#262422] border-0 text-[15px] text-[#1B1917] dark:text-[#F4EFE6] placeholder:text-[#A39D94] dark:placeholder:text-[#7A746C] focus:outline-none focus:ring-2 focus:ring-[#1B1917] dark:focus:ring-[var(--pastel-mint)]"
            />
          </label>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="text-[12.5px] font-medium text-[#57524C] dark:text-[#B3ACA2] px-1">
            Email or Vault ID
          </span>
          <input
            type="email"
            name="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@invictus.local"
            required
            className="w-full h-12 px-4 rounded-[16px] bg-white dark:bg-[#262422] border-0 text-[15px] text-[#1B1917] dark:text-[#F4EFE6] placeholder:text-[#A39D94] dark:placeholder:text-[#7A746C] focus:outline-none focus:ring-2 focus:ring-[#1B1917] dark:focus:ring-[var(--pastel-mint)]"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[12.5px] font-medium text-[#57524C] dark:text-[#B3ACA2]">
              Passphrase
            </span>
            {!isSignup && (
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6] cursor-pointer"
              >
                {isMobile ? "Forgot?" : "Forgot passphrase?"}
              </button>
            )}
          </div>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignup ? "Min 4 characters" : "••••••••••••"}
              minLength={isSignup ? 4 : undefined}
              required
              className="w-full h-12 pl-4 pr-11 rounded-[16px] bg-white dark:bg-[#262422] border-0 text-[15px] text-[#1B1917] dark:text-[#F4EFE6] placeholder:text-[#A39D94] dark:placeholder:text-[#7A746C] focus:outline-none focus:ring-2 focus:ring-[#1B1917] dark:focus:ring-[var(--pastel-mint)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide passphrase" : "Show passphrase"}
              className="absolute right-2 top-1/2 -translate-y-1/2 size-8 rounded-full flex items-center justify-center text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="size-4.5" />
              ) : (
                <Eye className="size-4.5" />
              )}
            </button>
          </div>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="mt-1 h-12 w-full rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="size-4.5 animate-spin" />
          ) : isSignup ? (
            <>
              <UserPlus className="size-4.5 stroke-[2]" />
              <span>Create Vault</span>
            </>
          ) : (
            <>
              <span>Sign in to Vault</span>
              <ArrowRight className="size-4.5 stroke-[2.2]" />
            </>
          )}
        </button>
      </form>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-[#ECE7DF] dark:bg-white/10" />
        <span className="font-mono text-[12px] text-[#57524C] dark:text-[#B3ACA2]">
          or
        </span>
        <span className="h-px flex-1 bg-[#ECE7DF] dark:bg-white/10" />
      </div>

      <button
        type="button"
        onClick={handleGuestLogin}
        className="h-12 w-full rounded-full bg-white dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer"
      >
        <Compass className="size-4.5 stroke-[2]" />
        <span>Explore offline (no account)</span>
      </button>

      {process.env.NODE_ENV === "development" && (
        <div className="flex items-center justify-between pt-2.5 border-t border-[#ECE7DF] dark:border-white/10">
          <span className="text-[12px] text-[#57524C] dark:text-[#B3ACA2]">
            Local dev?
          </span>
          <button
            type="button"
            onClick={handleFillDemo}
            className="font-mono text-[12px] font-medium text-[#1B1917] dark:text-[#F4EFE6] hover:underline cursor-pointer"
          >
            Fill Demo Credentials
          </button>
        </div>
      )}
    </>
  );

  return (
    <div
      className={cn(
        "min-h-[100dvh] w-full text-[#141210] p-5 lg:p-10 flex flex-col lg:flex-row items-stretch justify-between gap-8 select-none",
        bgClass
      )}
    >
      {/* ==================== MOBILE LAYOUT ==================== */}
      <div className="flex lg:hidden flex-col justify-between min-h-[calc(100dvh-2.5rem)] w-full max-w-[390px] mx-auto gap-5">
        <header className="flex items-center justify-between gap-3">
          {renderBrandPill(true)}
          <span className="px-3.5 py-1.5 rounded-full bg-white font-mono text-[12px] font-medium text-[#141210]">
            v{APP_VERSION_CONFIG.version}
          </span>
        </header>

        <div className="flex flex-col items-center text-center gap-3 pt-1">
          <StrobiCompanion
            size={88}
            gear="gladiator"
            state={STROBI_STATES[strobiIndex]}
            colorTheme={storeColor}
            expression={storeExpr}
            showAura={false}
            onClick={handleCycleStrobi}
          />
          <h1 className="font-heading text-[36px] leading-[1.03] tracking-[-0.02em] text-[#141210] max-w-[320px]">
            {tone === "rose"
              ? isSignup
                ? "Create your vault."
                : "Welcome back."
              : "Own your habits, tasks & money."}
          </h1>
          <p className="text-[14.5px] text-[#141210]/75 max-w-[300px]">
            Offline-first personal workspace. Zero trackers.
          </p>
          {isFromOnboarding && (
            <span className="px-3 py-1 rounded-full bg-white/90 text-[12px] font-medium text-[#141210]">
              Preferences saved — ready when you are
            </span>
          )}
        </div>

        <div className="rounded-[24px] bg-[#FAF7F2] dark:bg-[#1B1A18] p-5 flex flex-col gap-4">
          {renderAuthCardBody(true)}
        </div>

        <div className="flex justify-center pb-1">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 font-mono text-[12px] text-[#141210]">
            <ShieldCheck className="size-3.5 text-[#2E7D4F]" />
            <span>100% On-Device &amp; Encrypted</span>
          </span>
        </div>
      </div>

      {/* ==================== LAPTOP LAYOUT ==================== */}
      <div className="hidden lg:flex w-full flex-1 items-stretch justify-between gap-8">
        <section className="flex-1 flex flex-col justify-between gap-8 py-2 px-6">
          <header className="flex items-center justify-between gap-4">
            {renderBrandPill(false)}
          </header>

          <div className="max-w-[520px] flex flex-col gap-5">
            <div className="w-fit -rotate-3">
              <StrobiCompanion
                size={98}
                gear="gladiator"
                state={STROBI_STATES[strobiIndex]}
                colorTheme={storeColor}
                expression={storeExpr}
                showAura={false}
                onClick={handleCycleStrobi}
              />
            </div>

            <h1 className="font-heading text-[52px] leading-[1.03] tracking-[-0.015em] text-[#141210] text-balance">
              {tone === "rose"
                ? "Create your vault."
                : "Own your habits, tasks & money."}
            </h1>
            <p className="text-[15.5px] leading-[1.5] text-[#141210]/80 text-pretty max-w-prose">
              {tone === "rose"
                ? "Sync across devices with encrypted local-first backup. Your habits, tasks, and ledger stay yours."
                : "An offline-first personal workspace built for calm, daily execution. Zero trackers, zero cloud lock-in."}
            </p>

            <div className="flex items-center flex-wrap gap-2.5 pt-1">
              {tone === "rose" ? (
                <>
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white text-[12.5px] font-medium text-[#141210]">
                    <Lock className="size-3.5" />
                    <span>Encrypted Backup</span>
                  </span>
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white text-[12.5px] font-medium text-[#141210]">
                    <Zap className="size-3.5" />
                    <span>Local-First</span>
                  </span>
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white text-[12.5px] font-medium text-[#141210]">
                    <Shield className="size-3.5" />
                    <span>Zero Telemetry</span>
                  </span>
                </>
              ) : (
                DOMAIN_PILLS.map((pill) => (
                  <span
                    key={pill.label}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white text-[12.5px] font-medium text-[#141210]"
                  >
                    <span
                      className={cn("size-2 rounded-full shrink-0", pill.dot)}
                    />
                    <span>{pill.label}</span>
                  </span>
                ))
              )}
            </div>

            {isFromOnboarding && (
              <span className="w-fit px-3.5 py-1.5 rounded-full bg-white/90 text-[12.5px] font-medium text-[#141210]">
                Preferences saved — ready when you are
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 font-mono text-[12px] text-[#141210]">
              <ShieldCheck className="size-3.5 text-[#2E7D4F]" />
              <span>100% On-Device &amp; Encrypted</span>
            </span>
          </div>
        </section>

        <aside className="w-[460px] shrink-0 rounded-[24px] bg-[#FAF7F2] dark:bg-[#1B1A18] p-9 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-[36px] leading-[1.08] tracking-[-0.01em] text-[#1B1917] dark:text-[#F4EFE6]">
                {isSignup ? "Create your vault" : "Welcome back"}
              </h2>
              <p className="text-[13.5px] text-[#57524C] dark:text-[#B3ACA2]">
                Unlock your local vault or explore offline right away.
              </p>
            </div>

            {renderAuthCardBody(false)}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#ECE7DF] dark:border-white/10 font-mono text-[12px] text-[#57524C] dark:text-[#B3ACA2]">
            <span>No cloud lock-in</span>
            <span>Export anytime</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

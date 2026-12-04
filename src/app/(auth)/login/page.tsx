"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LogIn,
  UserPlus,
  Eye,
  EyeOff,
  Compass,
  Mail,
  Lock,
  User,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "@/components/shared/AuthProvider";
import { InvictusLogo } from "@/components/shared/InvictusLogo";
import { StrobiCompanion, type StrobiState } from "@/components/mascot/StrobiCompanion";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { soundFX } from "@/components/shared/SoundFX";
import { APP_VERSION_CONFIG } from "@/config/version";
import { cn } from "@/lib/utils";
import { strobiToast, toast } from "@/lib/utils/toasts";

const STROBI_STATES: StrobiState[] = ["idle", "celebrate", "fire"];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultTab = searchParams.get("tab") === "signup" ? "signup" : "login";
  const isFromOnboarding = searchParams.get("from") === "onboarding";

  const { enterGuestMode, login, signup } = useAuth();
  const [authSheetOpen, setAuthSheetOpen] = useState(
    defaultTab === "signup" || isFromOnboarding
  );
  const [activeTab, setActiveTab] = useState<"login" | "signup">(defaultTab);
  const [strobiIndex, setStrobiIndex] = useState(0);

  // Form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCycleStrobi = () => {
    soundFX.playPop();
    soundFX.vibrate(12);
    setStrobiIndex((prev) => (prev + 1) % STROBI_STATES.length);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error("Please provide both email and password.");
      return;
    }

    setLoading(true);
    try {
      if (activeTab === "login") {
        const loggedUser = await login(email.trim(), password);
        strobiToast.today(`Welcome back, ${loggedUser.displayName || "Gladiator"}!`, {
          quip: "Vault unlocked! Ready to conquer today.",
        });
        setAuthSheetOpen(false);
        router.push("/today");
      } else {
        if (password.length < 4) {
          toast.error("Password must be at least 4 characters long.");
          setLoading(false);
          return;
        }
        const newUser = await signup(email.trim(), password, name.trim());
        strobiToast.today(`Welcome, ${newUser.displayName || "Gladiator"}!`, {
          quip: "Your personal OS is calibrated & ready.",
        });
        setAuthSheetOpen(false);
        router.push("/today");
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Authentication failed. Please verify credentials.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = () => {
    soundFX.playPop();
    enterGuestMode("Guest Explorer");
    strobiToast.today("Welcome, Explorer!", {
      quip: "Offline-first mode unlocked.",
    });
    router.push("/today");
  };

  const handleFillDemo = () => {
    setEmail("alex@invictus.app");
    setPassword("invictus2026");
    if (activeTab === "signup") {
      setName("Alex Morgan");
    }
    toast.info("Demo credentials populated. Click Enter Vault to continue.");
  };

  return (
    <div className="w-full h-full max-w-md mx-auto flex flex-col justify-between py-4 sm:py-8 px-3 sm:px-4">
      {/* ─── TOP BAR: MINIMAL BRAND + VERSION ─── */}
      <header className="flex items-center justify-between">
        <InvictusLogo size="sm" variant="full" href="/" />
        <span className="inline-flex items-center bg-[#CEF431] text-[#161514] text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full border border-[#161514]">
          v{APP_VERSION_CONFIG.version}
        </span>
      </header>

      {/* ─── CENTER HERO: STROBI MASCOT + EDITORIAL HEADLINE ─── */}
      <main className="flex-1 flex flex-col items-center justify-center text-center space-y-5 py-6">
        <button
          type="button"
          onClick={handleCycleStrobi}
          aria-label="Tap Strobi mascot"
          className="p-4 rounded-3xl bg-white dark:bg-[#1C1A18] border-2 border-[#161514] dark:border-[#44403B] shadow-[4px_4px_0px_0px_#161514] dark:shadow-[4px_4px_0px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-[transform,box-shadow] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431] focus-visible:ring-offset-2"
        >
          <StrobiCompanion
            size={124}
            gear="gladiator"
            state={STROBI_STATES[strobiIndex]}
          />
        </button>

        <div className="space-y-2 max-w-xs sm:max-w-sm">
          <h1 className="font-heading font-black text-3xl sm:text-4xl text-[#161514] dark:text-[#FAF8F5] tracking-tight leading-[1.08]">
            Own your habits, tasks &amp; money.
          </h1>
          <p className="text-sm font-sans font-medium text-[#6B6B6B] dark:text-[#A8A29E]">
            Offline-first personal OS. Zero trackers.
          </p>
        </div>

        {isFromOnboarding && (
          <div className="px-3 py-1.5 rounded-full bg-[#CEF431]/25 border border-[#161514] dark:border-[#CEF431] text-xs font-heading font-bold text-[#161514] dark:text-[#CEF431]">
            Preferences saved — ready when you are
          </div>
        )}
      </main>

      {/* ─── BOTTOM THUMB ZONE: 2 FOCUSED ACTIONS ─── */}
      <footer className="space-y-2.5 pb-[env(safe-area-inset-bottom,0px)]">
        <button
          type="button"
          onClick={handleGuestLogin}
          className="w-full flex items-center justify-between py-3.5 px-4 rounded-2xl bg-[#CEF431] hover:bg-[#bfe628] text-[#161514] text-sm font-heading font-black uppercase tracking-wider border-2 border-[#161514] shadow-[3px_3px_0px_0px_#161514] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-[transform,background-color,box-shadow] cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] focus-visible:ring-offset-2"
        >
          <span className="flex items-center gap-2.5">
            <Compass className="size-4 stroke-[2.5]" />
            <span>Explore Offline (No Account)</span>
          </span>
          <ArrowRight className="size-4 stroke-[2.5] group-hover:translate-x-0.5 transition-transform" />
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playPop();
            setAuthSheetOpen(true);
          }}
          className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-white dark:bg-[#1C1A18] hover:bg-[#F1EFEA] dark:hover:bg-[#252321] text-[#161514] dark:text-[#FAF8F5] text-sm font-heading font-black uppercase tracking-wider border-2 border-[#161514] dark:border-[#44403B] shadow-[3px_3px_0px_0px_#161514] dark:shadow-[3px_3px_0px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-[transform,background-color,box-shadow] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431] focus-visible:ring-offset-2"
        >
          <LogIn className="size-4 stroke-[2.5]" />
          <span>Sign In or Create Vault</span>
        </button>

        <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] font-mono text-[#6B6B6B] dark:text-[#A8A29E]">
          <ShieldCheck className="size-3.5 text-[#047857] dark:text-[#03D26F]" />
          <span>100% On-Device &amp; Encrypted</span>
        </div>
      </footer>

      {/* ─── VAULT AUTH BOTTOM SHEET (MOBILE) / DIALOG (DESKTOP) ─── */}
      <ResponsiveFormContainer
        open={authSheetOpen}
        onOpenChange={setAuthSheetOpen}
        title={activeTab === "login" ? "Sign in to your vault" : "Create your vault"}
        description="Sync across devices with encrypted local-first backup."
        maxWidth="sm:max-w-md"
      >
        <div className="space-y-4 pt-1">
          {/* Segmented Dual Tabs Switcher */}
          <div className="grid grid-cols-2 p-1 bg-[#FAF8F5] dark:bg-[#1C1A18] border-2 border-[#161514] dark:border-[#2A2724] rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("login")}
              className={cn(
                "py-2 text-xs font-heading font-black uppercase tracking-wider rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431]",
                activeTab === "login"
                  ? "bg-[#161514] text-white dark:bg-[#FAF8F5] dark:text-[#161514] shadow-xs"
                  : "text-[#6B6B6B] dark:text-[#A8A29E] hover:text-[#161514] dark:hover:text-[#FAF8F5]"
              )}
            >
              <LogIn className="size-3.5 stroke-[2.5]" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("signup")}
              className={cn(
                "py-2 text-xs font-heading font-black uppercase tracking-wider rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431]",
                activeTab === "signup"
                  ? "bg-[#161514] text-white dark:bg-[#FAF8F5] dark:text-[#161514] shadow-xs"
                  : "text-[#6B6B6B] dark:text-[#A8A29E] hover:text-[#161514] dark:hover:text-[#FAF8F5]"
              )}
            >
              <UserPlus className="size-3.5 stroke-[2.5]" />
              <span>Create Account</span>
            </button>
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3">
            {activeTab === "signup" && (
              <div className="space-y-1">
                <label
                  htmlFor="login-full-name"
                  className="text-[11px] font-heading font-black uppercase tracking-wider text-[#161514] dark:text-[#FAF8F5] flex items-center gap-1"
                >
                  <User className="size-3 stroke-[2] text-[#6B6B6B] dark:text-[#A8A29E]" />
                  <span>Full Name</span>
                </label>
                <input
                  id="login-full-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex Morgan"
                  required
                  className="w-full bg-[#FAF8F5] dark:bg-[#1C1A18] rounded-xl border border-[#161514] dark:border-[#2A2724] px-3 py-2.5 text-base sm:text-sm font-mono font-medium text-[#161514] dark:text-[#FAF8F5] placeholder:text-[#A8A29E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431] focus:border-[#CEF431] dark:focus:border-[#CEF431] transition-colors"
                />
              </div>
            )}

            <div className="space-y-1">
              <label
                htmlFor="login-email"
                className="text-[11px] font-heading font-black uppercase tracking-wider text-[#161514] dark:text-[#FAF8F5] flex items-center gap-1"
              >
                <Mail className="size-3 stroke-[2] text-[#6B6B6B] dark:text-[#A8A29E]" />
                <span>Email Address</span>
              </label>
              <input
                id="login-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full bg-[#FAF8F5] dark:bg-[#1C1A18] rounded-xl border border-[#161514] dark:border-[#2A2724] px-3 py-2.5 text-base sm:text-sm font-mono font-medium text-[#161514] dark:text-[#FAF8F5] placeholder:text-[#A8A29E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431] focus:border-[#CEF431] dark:focus:border-[#CEF431] transition-colors"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="login-password"
                className="text-[11px] font-heading font-black uppercase tracking-wider text-[#161514] dark:text-[#FAF8F5] flex items-center gap-1"
              >
                <Lock className="size-3 stroke-[2] text-[#6B6B6B] dark:text-[#A8A29E]" />
                <span>Password</span>
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={activeTab === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={activeTab === "signup" ? "Min 4 characters" : "Your password"}
                  required
                  className="w-full bg-[#FAF8F5] dark:bg-[#1C1A18] rounded-xl border border-[#161514] dark:border-[#2A2724] px-3 py-2.5 text-base sm:text-sm font-mono font-medium text-[#161514] dark:text-[#FAF8F5] placeholder:text-[#A8A29E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431] focus:border-[#CEF431] dark:focus:border-[#CEF431] transition-colors pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B6B6B] dark:text-[#A8A29E] hover:text-[#161514] dark:hover:text-[#FAF8F5] cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#161514] hover:bg-[#2A2826] text-white dark:bg-[#CEF431] dark:text-[#161514] dark:hover:bg-[#bfe628] font-heading font-black text-xs uppercase tracking-wider border-2 border-[#161514] shadow-[2.5px_2.5px_0px_0px_#161514] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-[transform,background-color,box-shadow] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431] focus-visible:ring-offset-2"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="size-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                  <span>Authenticating...</span>
                </span>
              ) : activeTab === "login" ? (
                <span className="flex items-center gap-1.5">
                  <LogIn className="size-3.5 stroke-[2.5]" />
                  <span>Enter Vault</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <UserPlus className="size-3.5 stroke-[2.5]" />
                  <span>Create Vault</span>
                </span>
              )}
            </button>
          </form>

          {process.env.NODE_ENV === "development" && (
            <div className="pt-2 flex items-center justify-between text-[11px] text-[#6B6B6B] dark:text-[#A8A29E] border-t border-[#161514]/10 dark:border-[#2A2724]">
              <span className="font-medium">Local dev?</span>
              <button
                type="button"
                onClick={handleFillDemo}
                className="font-mono font-bold text-[#161514] dark:text-[#FAF8F5] hover:underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431]"
              >
                Fill Demo Credentials
              </button>
            </div>
          )}
        </div>
      </ResponsiveFormContainer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#0D0C0B] flex items-center justify-center p-4">
          <div className="h-8 w-8 rounded-full border-2 border-[#161514] dark:border-white border-t-transparent animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

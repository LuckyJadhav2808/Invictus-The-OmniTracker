"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  User,
  Download,
  Upload,
  Smartphone,
  ChevronRight,
  Check,
  Trash2,
  RefreshCw,
  Bug,
  Activity,
  KeyRound,
  LogOut,
  Eraser,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/components/shared/AuthProvider";
import { customUpdateUser, customUpdatePassword } from "@/lib/custom-auth";
import { useUIStore } from "@/store/ui-store";
import { BankSmsSettingsSection } from "@/components/settings/BankSmsSettingsSection";
import { ThemeColorSelector } from "@/components/settings/ThemeColorSelector";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { DeveloperInfoCard } from "@/components/settings/DeveloperInfoCard";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { StrobiCompanion } from "@/components/mascot/StrobiCompanion";
import { playCompletionSound, type SoundEffectType } from "@/lib/utils/completion-sound";
import { encryptVaultPayload, decryptVaultPayload } from "@/lib/vault/vault-crypto";
import { soundFX } from "@/components/shared/SoundFX";
import { strobiToast, toast } from "@/lib/utils/toasts";
import { APP_VERSION_CONFIG } from "@/config/version";
import { cn } from "@/lib/utils";

const UpdateCheckModal = dynamic(
  () => import("@/components/shared/UpdateCheckModal").then((m) => m.UpdateCheckModal),
  { ssr: false }
);
const ReportIssueModal = dynamic(
  () => import("@/components/shared/ReportIssueModal").then((m) => m.ReportIssueModal),
  { ssr: false }
);
const InAppDiagnosticsModal = dynamic(
  () => import("@/components/shared/InAppDiagnosticsModal").then((m) => m.InAppDiagnosticsModal),
  { ssr: false }
);

type SettingsTab = "general" | "spaces" | "alerts" | "security" | "vault";

const CURRENCIES = ["INR", "USD", "EUR", "GBP", "JPY", "AUD", "CAD"];
const TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Australia/Sydney",
];

function getInvictusCacheKeys(): string[] {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (
      key &&
      key.startsWith("invictus_") &&
      key !== "invictus_guest_mode" &&
      key !== "invictus_guest_name" &&
      key !== "invictus_onboarded" &&
      key !== "invictus_user_profile"
    ) {
      keys.push(key);
    }
  }
  return keys;
}

function SettingsPageContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, signOut, refreshUser, isGuest } = useAuth();
  const playfulToastsEnabled = useUIStore((s) => s.playfulToastsEnabled);
  const setPlayfulToastsEnabled = useUIStore((s) => s.setPlayfulToastsEnabled);

  const isGuestAccount =
    isGuest ||
    user?.uid === "guest-user" ||
    (typeof window !== "undefined" && localStorage.getItem("invictus_guest_mode") === "true");

  const [tab, setTab] = useState<SettingsTab>("general");
  const [displayName, setDisplayName] = useState("Alex Vance");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [currency, setCurrency] = useState("INR");
  const [weekStartsOn, setWeekStartsOn] = useState<0 | 1>(1);
  const [completionSound, setCompletionSound] = useState<SoundEffectType>("tap");
  const [isSaving, setIsSaving] = useState(false);

  // Security tab state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Vault / backup state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isDeleteSheetOpen, setIsDeleteSheetOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // Support modals
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);

  // Hydrate directly from real auth profile & app storage keys
  useEffect(() => {
    try {
      const profileStr = localStorage.getItem("invictus_user_profile");
      if (isGuestAccount && profileStr) {
        const parsed = JSON.parse(profileStr) as {
          displayName?: string;
          timezone?: string;
          currency?: string;
          weekStartsOn?: 0 | 1;
        };
        if (parsed.displayName) setDisplayName(parsed.displayName);
        if (parsed.timezone) setTimezone(parsed.timezone);
        if (parsed.currency) setCurrency(parsed.currency);
        if (parsed.weekStartsOn === 0 || parsed.weekStartsOn === 1) {
          setWeekStartsOn(parsed.weekStartsOn);
        }
      } else if (user) {
        setDisplayName(user.displayName || "");
        setTimezone(user.timezone || "Asia/Kolkata");
        setCurrency(user.currency || "INR");
        setWeekStartsOn(user.weekStartsOn === 0 ? 0 : 1);
      }

      const savedSound = localStorage.getItem("invictus_completion_sound");
      if (savedSound === "tap" || savedSound === "chime" || savedSound === "haptic" || savedSound === "off") {
        setCompletionSound(savedSound);
      }
    } catch {}
  }, [user, isGuestAccount]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const settingsData = {
        displayName: displayName.trim() || "Invictus User",
        timezone,
        weekStartsOn,
        currency,
      };

      if (user?.uid && !isGuestAccount) {
        customUpdateUser(user.uid, settingsData);
        refreshUser();
      } else {
        const existing = (() => {
          try {
            return JSON.parse(localStorage.getItem("invictus_user_profile") || "{}") as Record<string, unknown>;
          } catch {
            return {};
          }
        })();
        localStorage.setItem(
          "invictus_user_profile",
          JSON.stringify({ ...existing, ...settingsData })
        );
        localStorage.setItem("invictus_guest_name", settingsData.displayName);
      }

      localStorage.setItem("invictus_completion_sound", completionSound);
      soundFX.playCompleteChime();
      strobiToast.success("Preferences saved", {
        description: `${settingsData.currency} · ${settingsData.timezone}`,
      });
    } catch {
      strobiToast.error("Couldn't save preferences");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || isGuestAccount) {
      strobiToast.today("Sign in with email to set a password.");
      return;
    }
    if (newPassword.length < 6) {
      strobiToast.error("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      strobiToast.error("Passwords do not match.");
      return;
    }

    setIsChangingPassword(true);
    try {
      await customUpdatePassword(user.uid, newPassword);
      setNewPassword("");
      setConfirmPassword("");
      strobiToast.success("Password updated");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Couldn't update password";
      strobiToast.error(message);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleExportBackup = async () => {
    setIsExporting(true);
    try {
      soundFX.playPop();
      const keys = getInvictusCacheKeys();
      const localData: Record<string, unknown> = {};
      keys.forEach((key) => {
        const val = localStorage.getItem(key);
        if (val) {
          try {
            localData[key] = JSON.parse(val);
          } catch {
            localData[key] = val;
          }
        }
      });

      let cloudData: Record<string, unknown> | null = null;
      if (user?.uid && !isGuestAccount) {
        const uid = user.uid;
        const [habitsRes, logsRes, txRes, catRes, debtsRes, tasksRes, gymRes] =
          await Promise.allSettled([
            fetch(`/api/goals/habits?userId=${uid}`).then((r) => (r.ok ? r.json() : null)),
            fetch(`/api/goals/logs?userId=${uid}`).then((r) => (r.ok ? r.json() : null)),
            fetch(`/api/money/transactions?userId=${uid}`).then((r) => (r.ok ? r.json() : null)),
            fetch(`/api/money/categories?userId=${uid}`).then((r) => (r.ok ? r.json() : null)),
            fetch(`/api/money/debts?userId=${uid}`).then((r) => (r.ok ? r.json() : null)),
            fetch(`/api/tasks`).then((r) => (r.ok ? r.json() : null)),
            fetch(`/api/gym/routines`).then((r) => (r.ok ? r.json() : null)),
          ]);

        cloudData = {
          habits: habitsRes.status === "fulfilled" ? habitsRes.value : null,
          habitLogs: logsRes.status === "fulfilled" ? logsRes.value : null,
          transactions: txRes.status === "fulfilled" ? txRes.value : null,
          categories: catRes.status === "fulfilled" ? catRes.value : null,
          debts: debtsRes.status === "fulfilled" ? debtsRes.value : null,
          tasks: tasksRes.status === "fulfilled" ? tasksRes.value : null,
          gymRoutines: gymRes.status === "fulfilled" ? gymRes.value : null,
        };
      }

      const backup: Record<string, unknown> = {
        exportedAt: new Date().toISOString(),
        mode: isGuestAccount ? "guest" : "cloud",
        version: 2,
        user: user
          ? { uid: user.uid, email: user.email, displayName: user.displayName }
          : { uid: "guest", email: "guest@invictus.local", displayName },
        data: localData,
        ...(cloudData ? { cloudData } : {}),
      };

      const encryptedJson = await encryptVaultPayload(backup);
      const blob = new Blob([encryptedJson], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invictus-vault-${new Date().toISOString().split("T")[0]}.invictus.json`;
      a.click();
      URL.revokeObjectURL(url);
      soundFX.playCompleteChime();
      strobiToast.success("Encrypted backup exported", {
        description: "Secured with AES-GCM-256",
      });
    } catch {
      strobiToast.error("Couldn't export encrypted backup");
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    try {
      const rawText = await file.text();
      const parsed = (await decryptVaultPayload(rawText)) as {
        data?: Record<string, unknown>;
      };
      if (!parsed || typeof parsed !== "object" || !parsed.data) {
        throw new Error("Invalid backup file structure");
      }

      Object.entries(parsed.data).forEach(([key, value]) => {
        if (key.startsWith("invictus_")) {
          localStorage.setItem(
            key,
            typeof value === "string" ? value : JSON.stringify(value)
          );
        }
      });

      queryClient.invalidateQueries();
      soundFX.playCompleteChime();
      strobiToast.success("Backup restored", {
        description: `Imported ${Object.keys(parsed.data).length} records`,
      });
    } catch {
      strobiToast.error("Couldn't restore backup", {
        description: "Check that the file is a valid Invictus backup.",
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleClearCache = () => {
    soundFX.playPop();
    const keys = getInvictusCacheKeys();
    keys.forEach((k) => localStorage.removeItem(k));
    queryClient.invalidateQueries();
    strobiToast.success("Local cache cleared", {
      description: "Your profile and settings were kept.",
    });
  };

  const handleConfirmDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") return;
    setIsDeleting(true);
    try {
      if (user?.uid && !isGuestAccount) {
        const res = await fetch("/api/account/delete", { method: "DELETE" });
        if (!res.ok) {
          throw new Error("Cloud deletion failed. Please try again.");
        }
      }

      Object.keys(localStorage)
        .filter((k) => k.startsWith("invictus_"))
        .forEach((k) => localStorage.removeItem(k));

      queryClient.clear();
      setIsDeleteSheetOpen(false);
      setDeleteConfirmText("");
      strobiToast.today("Data deleted");
      router.push("/onboarding");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Couldn't delete account data";
      strobiToast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-butter)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[960px] px-5 sm:px-8 pt-4 flex flex-col gap-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                router.push("/today");
              }}
              aria-label="Back to Today"
              className="size-10 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowLeft className="size-4.5 stroke-[2.3]" />
            </button>

            <div className="hidden sm:block">
              <h1 className="font-heading text-[44px] leading-[0.9] tracking-[-0.02em] text-[#1B1917]">
                Settings
              </h1>
              <p className="font-mono text-[12px] text-[#1B1917]/70 mt-1">
                Local-First · v{APP_VERSION_CONFIG.version.split(".").slice(0, 2).join(".")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push("/profile")}
            aria-label="Open profile"
            className="sm:hidden size-10 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] cursor-pointer"
          >
            <User className="size-4.5" />
          </button>

          <div className="hidden sm:block rotate-6">
            <StrobiCompanion size={58} gear="gladiator" title="Strobi — Settings" />
          </div>
        </header>

        {/* Mobile Title */}
        <div className="sm:hidden flex items-start justify-between">
          <div>
            <h1 className="font-heading text-[48px] leading-[0.95] tracking-[-0.02em] text-[#1B1917]">
              Settings
            </h1>
            <p className="font-mono text-[12px] text-[#1B1917]/70 mt-1">
              Local-First · v{APP_VERSION_CONFIG.version.split(".").slice(0, 2).join(".")}
            </p>
          </div>
          <div className="rotate-6">
            <StrobiCompanion size={52} gear="gladiator" title="Strobi — Settings" />
          </div>
        </div>

        {/* 5-Pill Tabs */}
        <nav className="flex items-center gap-1 rounded-full bg-white p-1 overflow-x-auto no-scrollbar sm:w-fit">
          {(["general", "spaces", "alerts", "security", "vault"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setTab(t);
              }}
              className={cn(
                "h-9 px-4 rounded-full text-[13px] font-semibold capitalize cursor-pointer transition-colors shrink-0",
                tab === t ? "bg-[#1B1917] text-white" : "text-[#57524C] hover:text-[#1B1917]"
              )}
            >
              {t}
            </button>
          ))}
        </nav>

        {/* ================= GENERAL TAB ================= */}
        {tab === "general" && (
          <section className="rounded-[26px] bg-white p-5 sm:p-6 space-y-5">
            {/* Appearance: Light / Dark / System */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F0ECE6]">
              <div>
                <p className="text-[15px] font-semibold text-[#1B1917]">Appearance</p>
                <p className="text-[12.5px] text-[#57524C]">Switch between sunlit light and velvet obsidian dark</p>
              </div>
              <ThemeToggle variant="segmented" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="space-y-1.5">
                <label htmlFor="pref-name" className="text-[12.5px] font-medium text-[#57524C]">
                  Display Name
                </label>
                <input
                  id="pref-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-11 rounded-[14px] bg-[#F7F4EF] px-3.5 text-[14.5px] font-medium text-[#1B1917] outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pref-tz" className="text-[12.5px] font-medium text-[#57524C]">
                  Timezone
                </label>
                <select
                  id="pref-tz"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full h-11 rounded-[14px] bg-[#F7F4EF] px-3.5 text-[14.5px] font-medium text-[#1B1917] outline-none cursor-pointer"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>{tz}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pref-curr" className="text-[12.5px] font-medium text-[#57524C]">
                  Currency
                </label>
                <select
                  id="pref-curr"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full h-11 rounded-[14px] bg-[#F7F4EF] px-3.5 text-[14.5px] font-medium text-[#1B1917] outline-none cursor-pointer"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <p className="text-[12.5px] font-medium text-[#57524C]">Week Starts On</p>
                <div className="grid grid-cols-2 rounded-full bg-[#F7F4EF] p-1">
                  {([
                    { id: 1 as const, label: "Monday" },
                    { id: 0 as const, label: "Sunday" },
                  ]).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setWeekStartsOn(w.id)}
                      className={cn(
                        "h-9 rounded-full text-[13px] font-semibold cursor-pointer",
                        weekStartsOn === w.id ? "bg-[#1B1917] text-white" : "text-[#57524C]"
                      )}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[12.5px] font-medium text-[#57524C]">Habit Sound</p>
                <div className="grid grid-cols-4 rounded-full bg-[#F7F4EF] p-1">
                  {([
                    { id: "tap" as const, label: "Pop" },
                    { id: "chime" as const, label: "Chords" },
                    { id: "haptic" as const, label: "Thud" },
                    { id: "off" as const, label: "Mute" },
                  ]).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setCompletionSound(s.id);
                        localStorage.setItem("invictus_completion_sound", s.id);
                        playCompletionSound(s.id);
                      }}
                      className={cn(
                        "h-9 rounded-full text-[12px] font-semibold cursor-pointer",
                        completionSound === s.id ? "bg-[#1B1917] text-white" : "text-[#57524C]"
                      )}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#F0ECE6] flex items-center justify-between gap-4">
              <div>
                <p className="text-[15px] font-semibold text-[#1B1917]">Playful Toasts</p>
                <p className="text-[12.5px] text-[#57524C]">Celebrate streaks and logged wins with Strobi</p>
              </div>
              <button
                type="button"
                aria-label="Toggle playful toasts"
                onClick={() => {
                  soundFX.playPop();
                  setPlayfulToastsEnabled(!playfulToastsEnabled);
                }}
                className={cn(
                  "w-12 h-7 rounded-full p-0.5 transition-colors flex items-center cursor-pointer shrink-0",
                  playfulToastsEnabled ? "bg-[#1B1917] justify-end" : "bg-[#E7E1D8] justify-start"
                )}
              >
                <span className="size-6 rounded-full bg-white shadow-xs" />
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSave}
                className="w-full sm:w-auto h-11 px-6 rounded-full bg-[#1B1917] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform disabled:opacity-50"
              >
                <Check className="size-4 stroke-[2.5]" />
                <span>{isSaving ? "Saving…" : "Save Preferences"}</span>
              </button>
            </div>
          </section>
        )}

        {/* ================= SPACES TAB ================= */}
        {tab === "spaces" && (
          <div className="space-y-4">
            <section className="rounded-[26px] bg-white p-5 sm:p-6 space-y-3">
              <div>
                <p className="text-[16px] font-semibold text-[#1B1917]">Color Persona</p>
                <p className="text-[12.5px] text-[#57524C] mt-0.5">Personalize your accent palette across spaces</p>
              </div>
              <ThemeColorSelector />
            </section>

            <section className="rounded-[26px] bg-white divide-y divide-[#F0ECE6] overflow-hidden">
              {[
                { name: "Today Overview", sub: "Gold · Daily focus & agenda", href: "/today" },
                { name: "Habits & Health", sub: "Sky · Routines, Gym & Water", href: "/goals" },
                { name: "Tasks & Projects", sub: "Coral · Kanban, Matrix & Streams", href: "/tasks" },
                { name: "Money & Ledger", sub: "Mint · Budgets, Envelopes & IOUs", href: "/money" },
              ].map((sp) => (
                <button
                  key={sp.name}
                  type="button"
                  onClick={() => router.push(sp.href)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-[#FAF7F2]/60 cursor-pointer"
                >
                  <div>
                    <p className="text-[15px] font-semibold text-[#1B1917]">{sp.name}</p>
                    <p className="text-[12.5px] text-[#57524C] mt-0.5">{sp.sub}</p>
                  </div>
                  <ChevronRight className="size-4.5 text-[#A39D94]" />
                </button>
              ))}
            </section>
          </div>
        )}

        {/* ================= ALERTS TAB ================= */}
        {tab === "alerts" && (
          <div className="space-y-4">
            <section className="rounded-[26px] bg-white p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[16px] font-semibold text-[#1B1917]">Habit Reminders &amp; Alerts</p>
                <p className="text-[13px] text-[#57524C] mt-0.5">Configure per-habit notification times</p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/goals/reminders")}
                className="h-10 px-5 rounded-full bg-[#1B1917] text-white text-[13.5px] font-semibold cursor-pointer shrink-0"
              >
                Manage
              </button>
            </section>

            <section className="rounded-[26px] bg-white p-4 sm:p-5 overflow-hidden">
              <BankSmsSettingsSection />
            </section>
          </div>
        )}

        {/* ================= SECURITY TAB ================= */}
        {tab === "security" && (
          <div className="space-y-4">
            <section className="rounded-[26px] bg-white p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="size-10 rounded-full bg-[#F2EEE8] flex items-center justify-center shrink-0">
                  <KeyRound className="size-4.5 text-[#1B1917]" />
                </span>
                <div>
                  <p className="text-[16px] font-semibold text-[#1B1917]">Change Password</p>
                  <p className="text-[12.5px] text-[#57524C]">
                    {isGuestAccount
                      ? "You're in guest mode — sign in to manage a password."
                      : `Signed in as ${user?.email || "your account"}`}
                  </p>
                </div>
              </div>

              {!isGuestAccount && (
                <form onSubmit={handlePasswordChange} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 6 chars)"
                      className="w-full h-11 rounded-[14px] bg-[#F7F4EF] px-3.5 text-[14px] text-[#1B1917] outline-none"
                    />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="w-full h-11 rounded-[14px] bg-[#F7F4EF] px-3.5 text-[14px] text-[#1B1917] outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isChangingPassword || !newPassword}
                    className="h-10 px-5 rounded-full bg-[#1B1917] text-white text-[13.5px] font-semibold cursor-pointer disabled:opacity-40"
                  >
                    {isChangingPassword ? "Updating…" : "Update Password"}
                  </button>
                </form>
              )}
            </section>

            <section className="rounded-[26px] bg-white p-5 sm:p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[16px] font-semibold text-[#1B1917]">Sign Out</p>
                <p className="text-[12.5px] text-[#57524C]">End your current session on this device</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  soundFX.playPop();
                  await signOut();
                  router.push("/login");
                }}
                className="h-10 px-5 rounded-full bg-[#F2EEE8] text-[#1B1917] text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
              >
                <LogOut className="size-4" />
                <span>Sign out</span>
              </button>
            </section>
          </div>
        )}

        {/* ================= VAULT TAB ================= */}
        {tab === "vault" && (
          <div className="space-y-4">
            <section className="rounded-[26px] bg-white divide-y divide-[#F0ECE6] overflow-hidden">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImportBackup}
              />

              <button
                type="button"
                disabled={isExporting}
                onClick={handleExportBackup}
                className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-[#FAF7F2]/60 cursor-pointer disabled:opacity-50"
              >
                <span className="flex items-center gap-3.5">
                  <span className="size-10 rounded-full bg-[var(--pastel-mint)] flex items-center justify-center shrink-0">
                    <Download className="size-4.5 text-[#1B1917]" />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-[#1B1917]">
                      {isExporting ? "Encrypting…" : "Export Encrypted Backup"}
                    </span>
                    <span className="block text-[12.5px] text-[#57524C] mt-0.5">
                      AES-GCM-256 snapshot (local &amp; cloud)
                    </span>
                  </span>
                </span>
                <ChevronRight className="size-4.5 text-[#A39D94]" />
              </button>

              <button
                type="button"
                disabled={isImporting}
                onClick={() => fileInputRef.current?.click()}
                className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-[#FAF7F2]/60 cursor-pointer disabled:opacity-50"
              >
                <span className="flex items-center gap-3.5">
                  <span className="size-10 rounded-full bg-[var(--pastel-sky)] flex items-center justify-center shrink-0">
                    <Upload className="size-4.5 text-[#1B1917]" />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-[#1B1917]">
                      {isImporting ? "Restoring…" : "Import / Restore Backup"}
                    </span>
                    <span className="block text-[12.5px] text-[#57524C] mt-0.5">
                      Restore from an .invictus.json file
                    </span>
                  </span>
                </span>
                <ChevronRight className="size-4.5 text-[#A39D94]" />
              </button>

              {[
                { label: "Check for Updates", sub: `Current version v${APP_VERSION_CONFIG.version}`, icon: RefreshCw, action: () => setIsUpdateOpen(true) },
                { label: "Report a Bug or Idea", sub: "Send feedback straight to the builder", icon: Bug, action: () => setIsReportOpen(true) },
                { label: "Runtime Diagnostics", sub: "Inspect logs, offline queue & health", icon: Activity, action: () => setIsDiagnosticsOpen(true) },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      item.action();
                    }}
                    className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-[#FAF7F2]/60 cursor-pointer"
                  >
                    <span className="flex items-center gap-3.5">
                      <span className="size-10 rounded-full bg-[#F2EEE8] flex items-center justify-center shrink-0">
                        <Icon className="size-4.5 text-[#1B1917]" />
                      </span>
                      <span>
                        <span className="block text-[15px] font-semibold text-[#1B1917]">{item.label}</span>
                        <span className="block text-[12.5px] text-[#57524C] mt-0.5">{item.sub}</span>
                      </span>
                    </span>
                    <ChevronRight className="size-4.5 text-[#A39D94]" />
                  </button>
                );
              })}
            </section>

            <section className="rounded-[26px] bg-white p-4 sm:p-5 overflow-hidden">
              <DeveloperInfoCard />
            </section>

            <section className="rounded-[26px] bg-white p-6 space-y-3">
              <p className="text-[16px] font-semibold text-[#1B1917]">Storage &amp; Danger Zone</p>
              <p className="text-[13px] text-[#57524C]">
                Clear local cache safely, or permanently delete all data on this device and account.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleClearCache}
                  className="h-11 px-5 rounded-full bg-[#F2EEE8] text-[#1B1917] text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Eraser className="size-4" />
                  <span>Clear cache</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteConfirmText("");
                    setIsDeleteSheetOpen(true);
                  }}
                  className="h-11 px-5 rounded-full bg-[#FDECEC] text-[#B42318] text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="size-4" />
                  <span>Delete my data</span>
                </button>
              </div>
            </section>
          </div>
        )}

        {/* Quick Export & Updates Footer Row */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportBackup}
            className="rounded-[24px] bg-white p-5 flex items-center justify-between text-left active:scale-[0.985] transition-transform cursor-pointer disabled:opacity-50"
          >
            <span className="flex items-center gap-3.5">
              <span className="size-10 rounded-full bg-[#F2EEE8] flex items-center justify-center shrink-0">
                <Download className="size-4.5 text-[#1B1917]" />
              </span>
              <span>
                <span className="block text-[15px] font-semibold text-[#1B1917]">Export Backup</span>
                <span className="block font-mono text-[11.5px] text-[#57524C]">AES-256 encrypted JSON</span>
              </span>
            </span>
            <ChevronRight className="size-4.5 text-[#A39D94]" />
          </button>

          <button
            type="button"
            onClick={() => setIsUpdateOpen(true)}
            className="rounded-[24px] bg-white p-5 flex items-center justify-between text-left active:scale-[0.985] transition-transform cursor-pointer"
          >
            <span className="flex items-center gap-3.5">
              <span className="size-10 rounded-full bg-[#F2EEE8] flex items-center justify-center shrink-0">
                <Smartphone className="size-4.5 text-[#1B1917]" />
              </span>
              <span>
                <span className="block text-[15px] font-semibold text-[#1B1917]">Updates &amp; App</span>
                <span className="block text-[12px] text-[#57524C]">v{APP_VERSION_CONFIG.version}</span>
              </span>
            </span>
            <ChevronRight className="size-4.5 text-[#A39D94]" />
          </button>
        </section>
      </div>

      {/* Safe Typed Delete Confirmation Sheet */}
      <BottomSheet
        open={isDeleteSheetOpen}
        onOpenChange={setIsDeleteSheetOpen}
        title="Delete all data"
      >
        <div className="space-y-4 py-2">
          <p className="text-[14px] text-[#57524C] leading-relaxed">
            This permanently deletes your Invictus data on this device
            {!isGuestAccount ? " and synced cloud account" : ""}. Export a backup first if you might want it later.
          </p>
          <div className="space-y-1.5">
            <label htmlFor="delete-confirm" className="text-[12.5px] font-semibold text-[#1B1917]">
              Type DELETE to confirm
            </label>
            <input
              id="delete-confirm"
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full h-11 rounded-[14px] bg-[#F7F4EF] px-4 font-mono text-[14px] text-[#1B1917] outline-none"
            />
          </div>
          <button
            type="button"
            disabled={isDeleting || deleteConfirmText.trim().toUpperCase() !== "DELETE"}
            onClick={handleConfirmDeleteAccount}
            className="w-full h-12 rounded-full bg-[#B42318] text-white text-[14px] font-semibold cursor-pointer disabled:opacity-40"
          >
            {isDeleting ? "Deleting…" : "Permanently delete"}
          </button>
        </div>
      </BottomSheet>

      {isUpdateOpen && (
        <UpdateCheckModal open={isUpdateOpen} onOpenChange={setIsUpdateOpen} autoCheck={true} />
      )}
      {isReportOpen && (
        <ReportIssueModal open={isReportOpen} onOpenChange={setIsReportOpen} />
      )}
      {isDiagnosticsOpen && (
        <InAppDiagnosticsModal open={isDiagnosticsOpen} onOpenChange={setIsDiagnosticsOpen} />
      )}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-butter)]" />}>
      <SettingsPageContent />
    </Suspense>
  );
}

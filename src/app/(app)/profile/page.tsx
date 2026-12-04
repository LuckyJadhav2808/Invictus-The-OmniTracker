"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/shared/AuthProvider";
import { LogOut, Settings, User, Sparkles, RefreshCw } from "lucide-react";
import Link from "next/link";
import { UpdateCheckModal } from "@/components/shared/UpdateCheckModal";
import { YearlyActivityMatrix } from "@/components/profile/YearlyActivityMatrix";
import { APP_VERSION_CONFIG } from "@/config/version";
import { MobileAppBar } from "@/components/mobile/MobileAppBar";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { soundFX } from "@/components/shared/SoundFX";

export default function ProfilePage() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);

  const handleBack = () => {
    soundFX.playPop();
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/today");
    }
  };

  return (
    <div className="w-full max-w-xl lg:max-w-4xl mx-auto px-2 sm:px-4 py-2 sm:py-6 space-y-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] bg-[#FAF8F5] dark:bg-[#161514] select-none text-[#161514] dark:text-[#FAF8F5] min-h-screen transition-colors overflow-x-hidden">
      {/* ================= SLOT 1: UNIFIED APP BAR ================= */}
      <div className="-mx-2 -mt-2 sm:-mx-4 sm:-mt-4">
        <MobileAppBar
          title="Profile"
          onBack={handleBack}
          dateShortLabel={`v${APP_VERSION_CONFIG.version}`}
          showDynamicIsland={false}
          customMenuItems={
            <>
              <DropdownMenuItem
                onClick={() => {
                  soundFX.playPop();
                  router.push("/settings");
                }}
                className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-heading font-black cursor-pointer hover:bg-secondary focus:bg-secondary"
              >
                <Settings className="size-3.5" />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  soundFX.playPop();
                  setIsUpdateModalOpen(true);
                }}
                className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-heading font-black cursor-pointer hover:bg-secondary focus:bg-secondary"
              >
                <RefreshCw className="size-3.5" />
                <span>Check Updates</span>
              </DropdownMenuItem>
            </>
          }
        />
      </div>

      <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6">
        {/* User Info Card - Hero Focal Surface */}
        <div id="user-profile-card" className="neo-card-hero p-4 sm:p-6 space-y-4 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="size-13 sm:size-16 rounded-2xl bg-amber-400 border border-[#161514]/25 flex items-center justify-center shrink-0">
                <User className="size-6 sm:size-8 text-[#161514] stroke-[2.5]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-black text-base sm:text-lg text-[#161514] dark:text-[#FAF8F5] tracking-tight font-heading leading-tight break-words">
                  {user?.displayName || "Invictus Explorer"}
                </p>
                <p className="text-[#161514]/70 dark:text-[#FAF8F5]/70 text-xs font-semibold break-all">{user?.email}</p>
                <span className="inline-block mt-1.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 border border-emerald-600/25 dark:border-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                  Active Session
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#161514]/10 dark:border-white/10">
              <Link
                href="/settings"
                onClick={() => soundFX.playPop()}
                className="flex-1 sm:flex-initial min-h-[40px] px-3 py-2 rounded-xl bg-secondary hover:bg-muted border border-border text-foreground text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                title="Settings"
              >
                <Settings className="size-3.5 stroke-[2.2]" />
                <span>Settings</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setIsUpdateModalOpen(true);
                }}
                className="flex-1 sm:flex-initial min-h-[40px] px-3 py-2 rounded-xl bg-secondary hover:bg-muted border border-border text-foreground text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                title="Check for updates"
              >
                <RefreshCw className="size-3.5 stroke-[2.2]" />
                <span>Updates</span>
              </button>
            </div>
          </div>
        </div>

        {/* 365-DAY GITHUB-STYLE LIFE MOMENTUM MATRIX */}
        <div id="activity-matrix-section" className="scroll-mt-24 w-full max-w-full overflow-hidden">
          <YearlyActivityMatrix />
        </div>

        {/* Sign Out Button */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              signOut();
            }}
            className="w-full min-h-[44px] bg-card hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-400 font-bold text-xs tracking-wide py-3 px-5 rounded-2xl border border-rose-500/25 flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
          >
            <LogOut className="h-4 w-4 stroke-[2.5]" />
            <span>Sign Out of Account</span>
          </button>
        </div>

      </div>

      {/* In-App Update Modal */}
      <UpdateCheckModal
        open={isUpdateModalOpen}
        onOpenChange={setIsUpdateModalOpen}
      />
    </div>
  );
}

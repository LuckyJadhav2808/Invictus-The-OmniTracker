"use client";

import { useEffect, useState, Suspense } from "react";
import dynamic from "next/dynamic";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/components/shared/AuthProvider";
import { Sidebar } from "@/components/shared/Sidebar";
import { BottomNav } from "@/components/shared/BottomNav";
import { DesktopDiagonalFlowerMenu } from "@/components/shared/DesktopDiagonalFlowerMenu";
import { GlobalAnnouncementBanner } from "@/components/shared/GlobalAnnouncementBanner";
import { QuickActionModal } from "@/components/shared/QuickActionModal";
import { OmniWidgetSync } from "@/components/shared/OmniWidgetSync";

const LazyCommandPalette = dynamic(
  () => import("@/components/shared/CommandPalette").then((m) => m.CommandPalette),
  { ssr: false }
);
import { AutoUpdateBanner } from "@/components/shared/AutoUpdateBanner";
import { APP_VERSION_CONFIG } from "@/config/version";
import { InvictusLoadingScreen } from "@/components/shared/InvictusLoadingScreen";
import { PastelRouteSkeleton } from "@/components/shared/PastelRouteSkeleton";
import { getCustomSession } from "@/lib/custom-auth";
import { safeModeWatchdog } from "@/lib/runtime/safe-mode-watchdog";
import { SafeModeScreen } from "@/components/shared/SafeModeScreen";
import { migrationEngine } from "@/lib/offline/migration-engine";
import { NativeBackHandler } from "@/components/shared/NativeBackHandler";
import { initNativeStatusBar } from "@/lib/native/status-bar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [checking, setChecking] = useState(true);
  const [safeModeActive, setSafeModeActive] = useState(false);
  const [commandPaletteLoaded, setCommandPaletteLoaded] = useState(false);

  useEffect(() => {
    setMounted(true);
    const unsub = safeModeWatchdog.subscribe((status) => {
      setSafeModeActive(status.isSafeMode);
    });

    // Mark boot as healthy once layout is mounted cleanly
    const healthyTimer = setTimeout(() => {
      safeModeWatchdog.markBootAsHealthy();
    }, 1500);

    // Run safe client storage migration in background
    migrationEngine.runMigrations().catch(() => {});

    // Calibrate native mobile status bar to eliminate collisions
    let cleanupStatusBarListener: (() => void) | undefined;
    if (typeof window !== "undefined") {
      const isDark = document.documentElement.classList.contains("dark");
      initNativeStatusBar(isDark).catch(() => {});

      const onThemeChange = (e: Event) => {
        const customEvent = e as CustomEvent<{ resolved?: "light" | "dark" }>;
        const isCurrentlyDark = customEvent.detail?.resolved
          ? customEvent.detail.resolved === "dark"
          : document.documentElement.classList.contains("dark");
        initNativeStatusBar(isCurrentlyDark).catch(() => {});
      };
      window.addEventListener("invictus-theme-change", onThemeChange);
      cleanupStatusBarListener = () => {
        window.removeEventListener("invictus-theme-change", onThemeChange);
      };
    }

    const isGuest = localStorage.getItem("invictus_guest_mode") === "true";
    const session = getCustomSession();
    if (session || isGuest) {
      setChecking(false);
    }

    return () => {
      clearTimeout(healthyTimer);
      cleanupStatusBarListener?.();
      unsub();
    };
  }, []);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.push("/login");
      return;
    }

    setChecking(false);
  }, [user, loading, router]);

  // Lazy-mount CommandPalette only on first Cmd+K / Ctrl+K or button trigger
  useEffect(() => {
    if (commandPaletteLoaded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteLoaded(true);
      }
    };
    const onCustomOpen = () => {
      setCommandPaletteLoaded(true);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("invictus:open-command-palette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("invictus:open-command-palette", onCustomOpen);
    };
  }, [commandPaletteLoaded]);

  // Scroll Restoration: Reset custom viewport and window scroll to top on route change
  useEffect(() => {
    const scrollContainer = document.getElementById("main-scroll-container");
    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    }
    if (typeof window !== "undefined") {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  if (!mounted || loading || checking) {
    return <InvictusLoadingScreen />;
  }

  const getShellBg = () => {
    if (pathname.startsWith("/today")) return "bg-[var(--pastel-gold)]";
    if (pathname.startsWith("/goals/gym")) return "bg-[var(--pastel-gold)]";
    if (pathname.startsWith("/goals/nutrition")) return "bg-[var(--pastel-sky)]";
    if (pathname.startsWith("/goals/water")) return "bg-[var(--pastel-sky)]";
    if (pathname.startsWith("/goals/new")) return "bg-[var(--pastel-sky)]";
    if (pathname.startsWith("/goals/body")) return "bg-[var(--pastel-lavender)]";
    if (pathname.startsWith("/goals/reminders")) return "bg-[var(--pastel-butter)]";
    if (pathname.startsWith("/goals/streaks")) return "bg-[var(--pastel-mint)]";
    if (pathname.startsWith("/goals/recovery")) return "bg-[var(--pastel-lavender)]";
    if (pathname.startsWith("/goals/habits")) return "bg-[var(--pastel-sky)]";
    if (pathname.startsWith("/goals/analytics")) return "bg-[var(--pastel-lavender)]";
    if (pathname.startsWith("/goals/")) return "bg-[var(--pastel-gold)]";
    if (pathname.startsWith("/goals")) return "bg-[var(--pastel-sky)]";
    if (pathname.startsWith("/tasks")) return "bg-[var(--pastel-coral)]";
    if (pathname.startsWith("/money")) return "bg-[var(--pastel-mint)]";
    if (pathname.startsWith("/analytics")) return "bg-[var(--pastel-lavender)]";
    if (pathname.startsWith("/profile")) return "bg-[var(--pastel-butter)]";
    if (pathname.startsWith("/settings")) return "bg-[var(--pastel-butter)]";
    return "bg-[var(--canvas)]";
  };

  return (
    <div
      vaul-drawer-wrapper=""
      className={`min-h-screen lg:h-[100dvh] lg:overflow-hidden flex flex-col lg:flex-row ${getShellBg()} text-[var(--ink)] transition-colors`}
    >
      {/* Native Android & Mobile Backstack Manager */}
      <NativeBackHandler />

      {/* Desktop Persistent Sidebar */}
      <Sidebar />

      {/* Main Content Viewport (with mobile top & bottom safe area clearance) */}
      <main
        id="main-scroll-container"
        className="flex-1 min-h-screen lg:min-h-0 lg:h-[100dvh] relative overflow-y-visible lg:overflow-y-auto flex flex-col w-full max-w-full overflow-x-hidden pt-[var(--safe-area-top)] lg:pt-0 pb-[var(--safe-area-bottom)] lg:pb-0"
      >
        {/* Proactive Auto-Update Notification Banner */}
        <AutoUpdateBanner />

        {/* Global Admin Announcement Banner */}
        <GlobalAnnouncementBanner />

        {/* Dynamic Route Content */}
        <div className="flex-1 w-full">
          <Suspense fallback={<PastelRouteSkeleton />}>
            {children}
          </Suspense>
        </div>

        {/* Minimalist Footer (Hidden on Stitch full-bleed pages) */}
        {!pathname.startsWith("/today") &&
          !pathname.startsWith("/goals") &&
          !pathname.startsWith("/tasks") &&
          !pathname.startsWith("/money") &&
          !pathname.startsWith("/settings") && (
          <footer className="hidden lg:flex mt-auto py-4 px-6 lg:pr-24 items-center justify-between w-full text-[var(--ink-tertiary)] text-[12px] font-medium gap-4 select-none transition-colors">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[var(--ink-muted)]">Invictus</span>
              <span>·</span>
              <span className="font-mono text-[11px]">v{APP_VERSION_CONFIG.version}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("invictus:open-command-palette"));
                }
              }}
              className="bg-[var(--surface-recessed)] px-3 py-1 rounded-full text-[12px] font-medium text-[var(--ink)] flex items-center gap-1.5 hover:bg-[var(--surface)] transition-colors cursor-pointer"
              title="Open Quick Search (⌘K)"
            >
              <kbd className="font-mono text-[10px] text-[var(--ink-muted)]">⌘K</kbd>
              <span>Search</span>
            </button>
          </footer>
        )}
      </main>

      {/* Global Modals & Background Synchronization */}
      <Suspense fallback={null}>
        <QuickActionModal />
        {commandPaletteLoaded && <LazyCommandPalette initialOpen={true} />}
        <OmniWidgetSync />
      </Suspense>

      {/* Mobile 5-Tab Persistent Navigation */}
      <BottomNav />

      {/* Desktop Corner Diagonal Flower Quick Actions */}
      <DesktopDiagonalFlowerMenu />

      {/* Bootloader Safe-Mode Circuit Breaker Recovery Dialog */}
      {safeModeActive && (
        <SafeModeScreen onDismiss={() => setSafeModeActive(false)} />
      )}
    </div>
  );
}

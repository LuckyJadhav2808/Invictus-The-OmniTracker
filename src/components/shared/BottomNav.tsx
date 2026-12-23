"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SunMedium,
  CheckSquare,
  Kanban,
  Wallet,
} from "lucide-react";
import { useRef, useState, useEffect, Suspense } from "react";
import { useUIStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";
import { soundFX } from "@/components/shared/SoundFX";
import { ActionSheet } from "@/components/mobile/ActionSheet";
import { HalfFlowerMenu } from "@/components/mobile/HalfFlowerMenu";

function BottomNavContent() {
  const pathname = usePathname();
  const { setActiveTracker } = useUIStore();
  const lastNavClickRef = useRef<number>(0);
  const [isActionSheetOpen, setIsActionSheetOpen] = useState(false);

  // Global listener for action sheet trigger
  useEffect(() => {
    const handleOpenSheet = () => {
      soundFX.playPop();
      soundFX.vibrate(20);
      setIsActionSheetOpen(true);
    };
    window.addEventListener("invictus:open-action-sheet", handleOpenSheet);
    return () => window.removeEventListener("invictus:open-action-sheet", handleOpenSheet);
  }, []);

  const leftNavItems = [
    {
      href: "/today",
      icon: SunMedium,
      label: "Today",
      value: "today",
    },
    {
      href: "/goals",
      icon: CheckSquare,
      label: "Habits",
      value: "life",
    },
  ];

  const rightNavItems = [
    {
      href: "/tasks",
      icon: Kanban,
      label: "Tasks",
      value: "tasks",
    },
    {
      href: "/money",
      icon: Wallet,
      label: "Money",
      value: "money",
    },
  ];

  const isLinkActive = (href: string) => {
    const targetPath = href.split("?")[0];
    if (targetPath === "/today" && pathname === "/today") return true;
    if (targetPath !== "/today" && pathname.startsWith(targetPath)) return true;
    return false;
  };

  const triggerHaptic = () => {
    if (typeof window !== "undefined" && "navigator" in window && "vibrate" in navigator) {
      try {
        navigator.vibrate(8);
      } catch {}
    }
  };

  const handleNavClick = (e: React.MouseEvent, item: any, isActive: boolean) => {
    const now = Date.now();
    if (isActive) {
      const scrollContainer = document.getElementById("main-scroll-container");
      const isScrolled =
        (scrollContainer && scrollContainer.scrollTop > 10) ||
        (typeof window !== "undefined" && window.scrollY > 10);

      if (isScrolled) {
        e.preventDefault();
        if (scrollContainer && scrollContainer.scrollTop > 0) {
          scrollContainer.scrollTo({ top: 0, behavior: "smooth" });
        }
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
          document.documentElement.scrollTo({ top: 0, behavior: "smooth" });
        }
        soundFX.playPop();
        triggerHaptic();
        return;
      }
      if (now - lastNavClickRef.current < 250) {
        e.preventDefault();
        return;
      }
    }
    lastNavClickRef.current = now;
    soundFX.playPop();
    triggerHaptic();
    if (item.value && item.value !== "today") {
      setActiveTracker(item.value as any);
    }
  };

  return (
    <>
      <nav
        aria-label="Mobile Primary Navigation"
        className="pointer-events-none fixed bottom-0 left-0 right-0 z-40 lg:hidden px-4 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] flex justify-center select-none"
      >
        <div className="pointer-events-auto w-full max-w-[360px] rounded-full bg-white/95 dark:bg-[#221F1C]/95 backdrop-blur-md shadow-[0_8px_28px_rgba(27,25,23,0.12)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.4)] px-2.5 py-1.5 flex items-center justify-between relative">
          {/* Left Nav Tabs: Today, Habits */}
          <div className="flex items-center flex-1 justify-evenly">
            {leftNavItems.map((item) => {
              const isActive = isLinkActive(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  aria-label={item.label}
                  title={item.label}
                  onClick={(e) => handleNavClick(e, item, isActive)}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-full cursor-pointer transition-all duration-150 active:scale-95 select-none relative min-w-[46px] min-h-[44px]",
                    isActive
                      ? "text-[#1B1917] dark:text-[#FAF7F2]"
                      : "text-[#A39D94] dark:text-[#787169] hover:text-[#1B1917] dark:hover:text-[#FAF7F2]"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-5 transition-transform",
                      isActive ? "stroke-[2.4]" : "stroke-[1.9]"
                    )}
                  />
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="size-1 rounded-full bg-[#E85A34] mt-0.5"
                    />
                  )}
                  <span className="sr-only">{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Center Quick-Add Half-Flower Trigger */}
          <div className="relative mx-1.5 shrink-0 z-20">
            <HalfFlowerMenu onOpenActionSheet={() => setIsActionSheetOpen(true)} />
          </div>

          {/* Right Nav Tabs: Tasks, Money */}
          <div className="flex items-center flex-1 justify-evenly">
            {rightNavItems.map((item) => {
              const isActive = isLinkActive(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  aria-label={item.label}
                  title={item.label}
                  onClick={(e) => handleNavClick(e, item, isActive)}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-full cursor-pointer transition-all duration-150 active:scale-95 select-none relative min-w-[46px] min-h-[44px]",
                    isActive
                      ? "text-[#1B1917] dark:text-[#FAF7F2]"
                      : "text-[#A39D94] dark:text-[#787169] hover:text-[#1B1917] dark:hover:text-[#FAF7F2]"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-5 transition-transform",
                      isActive ? "stroke-[2.4]" : "stroke-[1.9]"
                    )}
                  />
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="size-1 rounded-full bg-[#E85A34] mt-0.5"
                    />
                  )}
                  <span className="sr-only">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Global Context-Aware Action Sheet */}
      <ActionSheet
        open={isActionSheetOpen}
        onOpenChange={setIsActionSheetOpen}
      />
    </>
  );
}

export function BottomNav() {
  return (
    <Suspense fallback={null}>
      <BottomNavContent />
    </Suspense>
  );
}

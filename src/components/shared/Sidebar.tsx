"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/shared/AuthProvider";
import { Suspense, useRef } from "react";
import {
  SunMedium,
  CheckSquare,
  ListChecks,
  Wallet,
  BarChart2,
  Settings,
  ShieldCheck,
  User,
  LogOut,
  Zap,
  Sun,
  Moon,
} from "lucide-react";
import { useUIStore } from "@/store/ui-store";
import { useTheme } from "@/lib/hooks/useTheme";
import { APP_VERSION_CONFIG } from "@/config/version";
import { cn } from "@/lib/utils";

function MiniStrobiMark() {
  return (
    <span className="size-9 rounded-full bg-white flex items-center justify-center shrink-0" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="17" r="10.5" fill="#67C7E4" />
        <path d="M16 6.5V3.5" stroke="#1B1917" strokeWidth="2" strokeLinecap="round" />
        <circle cx="16" cy="3" r="1.8" fill="#E6BA62" />
        <circle cx="12.5" cy="16" r="1.5" fill="#1B1917" />
        <circle cx="19.5" cy="16" r="1.5" fill="#1B1917" />
        <path
          d="M13 19.5C14 21 18 21 19 19.5"
          stroke="#1B1917"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="10.5" cy="18.5" r="1.4" fill="#F2A79A" />
        <circle cx="21.5" cy="18.5" r="1.4" fill="#F2A79A" />
      </svg>
    </span>
  );
}

function SidebarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { setActiveTracker } = useUIStore();
  const { isDark, toggleTheme } = useTheme();
  const lastNavClickRef = useRef<number>(0);

  const primaryNavItems = [
    {
      href: "/today",
      label: "Today Overview",
      icon: SunMedium,
      value: "today",
      dotClass: "bg-[var(--pastel-gold)]",
    },
    {
      href: "/goals",
      label: "Habits & Health",
      icon: CheckSquare,
      value: "life",
      dotClass: "bg-[var(--pastel-sky)]",
    },
    {
      href: "/tasks",
      label: "Tasks & Projects",
      icon: ListChecks,
      value: "tasks",
      dotClass: "bg-[var(--pastel-coral)]",
    },
    {
      href: "/money",
      label: "Money & Ledger",
      icon: Wallet,
      value: "money",
      dotClass: "bg-[var(--pastel-mint)]",
    },
  ];

  const secondaryNavItems = [
    {
      href: "/analytics",
      label: "Analytics Hub",
      icon: BarChart2,
    },
    {
      href: "/settings",
      label: "Settings",
      icon: Settings,
    },
  ];

  const isAdmin =
    user?.email?.toLowerCase() === "luckymanojjadhav@gmail.com" ||
    user?.role === "admin";

  return (
    <div className="hidden lg:block w-[272px] shrink-0 p-4 pr-0 h-[100dvh] z-20 select-none">
      <aside className="h-full w-full rounded-[24px] bg-[#FAF7F2] dark:bg-[#221F1C] px-5 py-6 flex flex-col justify-between overflow-y-auto transition-colors">
        <div className="flex flex-col gap-6">
          {/* Brand + Strobi Header (Stitch Exact) */}
          <div className="flex items-center justify-between px-1">
            <Link href="/today" className="flex items-center gap-2.5 group">
              <MiniStrobiMark />
              <span className="font-heading text-[21px] tracking-tight text-[#1B1917] dark:text-[#FAF7F2]">
                INVICTUS
              </span>
            </Link>
            <span className="font-mono text-[11.5px] font-medium text-[#57524C] dark:text-[#A9A298]">
              v{APP_VERSION_CONFIG.version.split(".").slice(0, 2).join(".")}
            </span>
          </div>

          {/* Single Global Quick Add CTA */}
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("invictus:open-quick-actions"));
              }
            }}
            className="w-full h-12 px-4 rounded-full bg-[#1B1917] dark:bg-[#FAF7F2] text-[#FAF7F2] dark:text-[#171513] flex items-center justify-between transition-transform duration-150 active:scale-95 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-[14px] font-semibold">
              <Zap className="size-4 fill-current stroke-[2]" />
              <span>Quick add</span>
            </span>
            <kbd className="font-mono text-[11.5px] opacity-75">⌘K</kbd>
          </button>

          {/* Color-Coded Spaces */}
          <nav aria-label="Spaces" className="flex flex-col gap-1">
            <p className="px-3 mb-1 text-[12px] font-medium text-[#57524C] dark:text-[#A9A298]">
              Spaces
            </p>
            {primaryNavItems.map((item) => {
              const isActive =
                item.href === "/today"
                  ? pathname === "/today"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    const now = Date.now();
                    if (now - lastNavClickRef.current < 250 && isActive) {
                      e.preventDefault();
                      return;
                    }
                    lastNavClickRef.current = now;
                    if (item.value !== "today") {
                      setActiveTracker(item.value as any);
                    }
                  }}
                  className={cn(
                    "flex items-center justify-between px-3 py-2.5 rounded-full text-[14px] transition-colors cursor-pointer",
                    isActive
                      ? "bg-white dark:bg-[#2D2925] text-[#1B1917] dark:text-[#FAF7F2] font-semibold"
                      : "text-[#57524C] dark:text-[#A9A298] font-medium hover:bg-[#EFECE6] dark:hover:bg-[#2D2925]/70 hover:text-[#1B1917] dark:hover:text-[#FAF7F2]"
                  )}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        "size-[18px]",
                        isActive ? "stroke-[2.2]" : "stroke-[1.9]"
                      )}
                    />
                    <span>{item.label}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "rounded-full shrink-0 transition-all",
                      isActive ? "size-2.5" : "size-2",
                      item.dotClass
                    )}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Secondary Navigation */}
          <nav aria-label="More" className="flex flex-col gap-1">
            <p className="px-3 mb-1 text-[12px] font-medium text-[#57524C] dark:text-[#A9A298]">
              More
            </p>
            {secondaryNavItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2.5 rounded-full text-[14px] transition-colors cursor-pointer",
                    isActive
                      ? "bg-white dark:bg-[#2D2925] text-[#1B1917] dark:text-[#FAF7F2] font-semibold"
                      : "text-[#57524C] dark:text-[#A9A298] font-medium hover:bg-[#EFECE6] dark:hover:bg-[#2D2925]/70 hover:text-[#1B1917] dark:hover:text-[#FAF7F2]"
                  )}
                >
                  <Icon className="size-[18px] stroke-[1.9]" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {isAdmin && (
              <Link
                href="/admin"
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2.5 rounded-full text-[14px] transition-colors cursor-pointer",
                  pathname.startsWith("/admin")
                    ? "bg-white dark:bg-[#2D2925] text-[#1B1917] dark:text-[#FAF7F2] font-semibold"
                    : "text-[#57524C] dark:text-[#A9A298] font-medium hover:bg-[#EFECE6]"
                )}
              >
                <ShieldCheck className="size-[18px] stroke-[1.9]" />
                <span>Admin</span>
              </Link>
            )}
          </nav>
        </div>

        {/* Compact Footer Row (Profile + Theme Toggle + Sign Out — Stitch Exact) */}
        <div className="pt-4 border-t border-[#F0ECE6] dark:border-[#322E2A] flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 p-2 rounded-[20px] bg-white dark:bg-[#2D2925]">
            <Link href="/profile" className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="size-8 rounded-full bg-[#1B1917] dark:bg-[#FAF7F2] text-[#FAF7F2] dark:text-[#171513] flex items-center justify-center font-semibold text-[12px] shrink-0">
                {user?.displayName ? (
                  user.displayName.charAt(0).toUpperCase()
                ) : (
                  <User className="size-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-[#1B1917] dark:text-[#FAF7F2] truncate leading-tight">
                  {user?.displayName || "Invictus User"}
                </p>
                <p className="font-mono text-[11px] text-[#57524C] dark:text-[#A9A298] truncate leading-tight mt-0.5">
                  {user?.email || "guest@invictus.local"}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
              aria-label="Toggle theme mode"
              className="size-8 rounded-full bg-[#EFECE6] dark:bg-[#221F1C] flex items-center justify-center text-[#1B1917] dark:text-[#FAF7F2] shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              {isDark ? (
                <Moon className="size-4 stroke-[2]" />
              ) : (
                <Sun className="size-4 stroke-[2]" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={async () => {
              await signOut();
              router.push("/login");
            }}
            className="inline-flex items-center gap-2 px-2 py-1 text-[#57524C] dark:text-[#A9A298] hover:text-[var(--danger)] text-[12.5px] font-medium w-fit cursor-pointer transition-colors"
          >
            <LogOut className="size-4 stroke-[1.9]" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </div>
  );
}

export function Sidebar() {
  return (
    <Suspense fallback={null}>
      <SidebarContent />
    </Suspense>
  );
}

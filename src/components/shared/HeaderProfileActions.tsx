"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { Settings } from "lucide-react";
import { useAuth } from "@/components/shared/AuthProvider";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

interface HeaderProfileActionsProps {
  className?: string;
}

function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function HeaderProfileActions({ className }: HeaderProfileActionsProps) {
  const router = useRouter();
  const { user } = useAuth();

  const initials = useMemo(() => {
    const localName =
      typeof window !== "undefined"
        ? localStorage.getItem("invictus_guest_name")
        : null;
    return getInitials(user?.displayName || localName);
  }, [user?.displayName]);

  return (
    <div className={cn("flex lg:hidden items-center gap-2 shrink-0", className)}>
      <button
        type="button"
        onClick={() => {
          soundFX.playPop();
          router.push("/profile");
        }}
        aria-label="Open profile"
        title="Profile"
        className="size-10 rounded-full bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F7F4EE] dark:text-[#141210] flex items-center justify-center text-[13px] font-bold tracking-tight shadow-[0_2px_8px_rgba(23,21,19,0.12)] active:scale-95 transition-transform cursor-pointer"
      >
        {initials}
      </button>
      <button
        type="button"
        onClick={() => {
          soundFX.playPop();
          router.push("/settings");
        }}
        aria-label="Open settings"
        title="Settings"
        className="size-10 rounded-full bg-white text-[#1B1917] flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
      >
        <Settings className="size-4.5 stroke-[2.2]" />
      </button>
    </div>
  );
}

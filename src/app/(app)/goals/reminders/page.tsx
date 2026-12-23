"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Bell, Clock, Check } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import { useHabits, useUpdateHabit } from "@/lib/queries/goals";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

const TIME_SLOTS = [
  { label: "Off", value: "" },
  { label: "Morning · 08:00 AM", value: "08:00 AM" },
  { label: "Noon · 12:00 PM", value: "12:00 PM" },
  { label: "Evening · 07:00 PM", value: "07:00 PM" },
  { label: "Night · 10:00 PM", value: "10:00 PM" },
];

function RemindersPageContent() {
  const router = useRouter();
  const { data: habits = [] } = useHabits();
  const updateHabit = useUpdateHabit();

  const [permStatus, setPermStatus] = useState<string>("default");
  const [editingHabit, setEditingHabit] = useState<{ id: string; title: string; time: string } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermStatus(Notification.permission);
    }
  }, []);

  const requestPermission = async () => {
    soundFX.playPop();
    if (typeof window === "undefined" || !("Notification" in window)) {
      strobiToast.habits("Browser notifications aren't supported on this device");
      return;
    }
    const res = await Notification.requestPermission();
    setPermStatus(res);
    if (res === "granted") strobiToast.habits("Notifications enabled");
  };

  const activeCount = habits.filter((h) => h.reminderTime).length;

  const handleSetTime = async (time: string) => {
    if (!editingHabit) return;
    soundFX.playCompleteChime();
    try {
      await updateHabit.mutateAsync({ id: editingHabit.id, reminderTime: time });
      strobiToast.habits(time ? `Reminder set to ${time}` : "Reminder turned off");
      setEditingHabit(null);
    } catch {
      strobiToast.error("Couldn't update reminder");
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-butter)] text-[#1B1917] pb-28 lg:pb-12">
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
        </header>

        {/* Hero Heading + Die-Cut Bell Sticker */}
        <section className="flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <h1 className="font-heading text-[56px] sm:text-[64px] leading-[0.95] tracking-[-0.02em] text-[#1B1917]">
              Alerts
            </h1>
            <p className="text-[14px] font-medium text-[#1B1917]/75">
              {activeCount} active habit {activeCount === 1 ? "reminder" : "reminders"}
            </p>
          </div>

          <div className="rotate-[-6deg] shrink-0 select-none" aria-hidden="true">
            <svg width="88" height="88" viewBox="0 0 96 96" fill="none" className="drop-shadow-[0_3px_6px_rgba(23,21,19,0.12)]">
              <defs>
                <linearGradient id="bellGrad" x1="24" y1="16" x2="72" y2="76" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFE875" />
                  <stop offset="100%" stopColor="#F5A623" />
                </linearGradient>
                <path
                  id="bellSilhouette"
                  d="M48 14C44.5 14 42 16.5 42 19.8C30.8 22.8 24 32.5 24 44.5V56.5L18 64.5C17.2 65.6 18 67 19.4 67H38C38 72.5 42.5 77 48 77C53.5 77 58 72.5 58 67H76.6C78 67 78.8 65.6 78 64.5L72 56.5V44.5C72 32.5 65.2 22.8 54 19.8C54 16.5 51.5 14 48 14Z"
                />
              </defs>
              <use href="#bellSilhouette" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="12" strokeLinejoin="round" />
              <use href="#bellSilhouette" fill="url(#bellGrad)" stroke="#B87600" strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M35 33C33 36.5 32 41 32 46" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.72" />
              <circle cx="48" cy="69" r="5" fill="#B87600" />
            </svg>
          </div>
        </section>

        {/* Permission Status Card */}
        <section className="rounded-[24px] bg-white p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="size-11 rounded-full bg-[#FFF4CC] flex items-center justify-center shrink-0">
              <Bell className="size-5 text-[#B87600] stroke-[2.2]" />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[#1B1917]">Device notifications</p>
              <p className="text-[12.5px] text-[#57524C] mt-0.5">
                {permStatus === "granted"
                  ? "Enabled — gentle nudges on time"
                  : permStatus === "denied"
                  ? "Blocked in browser settings"
                  : "Turn on to get timely reminders"}
              </p>
            </div>
          </div>

          {permStatus !== "granted" && (
            <button
              type="button"
              onClick={requestPermission}
              className="h-10 px-4 rounded-full bg-[#1B1917] text-white text-[13px] font-semibold shrink-0 cursor-pointer"
            >
              Enable
            </button>
          )}
        </section>

        {/* Habit Reminders List */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#1B1917]">Your habits</h2>
            <span className="text-[13px] text-[#1B1917]/65">tap to edit time</span>
          </div>

          <div className="rounded-[24px] bg-white divide-y divide-[#F0ECE6] overflow-hidden">
            {habits.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-[15px] font-semibold text-[#1B1917]">No habits yet</p>
                <button
                  type="button"
                  onClick={() => router.push("/goals/new")}
                  className="h-10 px-5 rounded-full bg-[#1B1917] text-white text-[13.5px] font-semibold cursor-pointer"
                >
                  Create your first habit
                </button>
              </div>
            ) : (
              habits.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    setEditingHabit({ id: h.id, title: h.title, time: h.reminderTime || "" });
                  }}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#FAF7F2]/60 transition-colors cursor-pointer"
                >
                  <span className="text-[15px] font-semibold text-[#1B1917] truncate">
                    {h.title}
                  </span>
                  <span
                    className={cn(
                      "px-3 py-1 rounded-full font-mono text-[12px] font-medium inline-flex items-center gap-1 shrink-0",
                      h.reminderTime
                        ? "bg-[#FFF0B3] text-[#1B1917]"
                        : "bg-[#F2EEE8] text-[#6B655D]"
                    )}
                  >
                    <Clock className="size-3" />
                    <span>{h.reminderTime || "Off"}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Time Slot Picker Sheet */}
      <BottomSheet
        open={editingHabit !== null}
        onOpenChange={(open) => !open && setEditingHabit(null)}
        title={editingHabit?.title || "Set reminder"}
      >
        <div className="divide-y divide-[#F0ECE6] py-1">
          {TIME_SLOTS.map((slot) => (
            <button
              key={slot.label}
              type="button"
              onClick={() => handleSetTime(slot.value)}
              className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[15px] font-medium text-[#1B1917]">{slot.label}</span>
              {editingHabit?.time === slot.value && (
                <Check className="size-4 text-[#1B1917] stroke-[2.6]" />
              )}
            </button>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}

export default function RemindersPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-butter)]" />}>
      <RemindersPageContent />
    </Suspense>
  );
}

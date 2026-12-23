"use client";

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { X, Plus, ChevronDown, Check } from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import { useAddHabit } from "@/lib/queries/goals";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

const EMOJI_GROUPS = [
  {
    label: "Daily staples",
    items: ["💪", "💧", "📖", "🧘", "🏃", "🚶", "🥗", "💊", "☀️", "🌙", "🛏️", "☕"],
  },
  {
    label: "Focus & craft",
    items: ["🎯", "✍️", "💻", "🎧", "🧠", "⏱️", "📝", "🎨", "🎵", "📚", "🔥", "⚡"],
  },
  {
    label: "Care & calm",
    items: ["🫧", "🌿", "🍵", "🧴", "🪥", "🚿", "🫶", "✨", "🌻", "🫁", "😴", "🧹"],
  },
];

const COLOR_OPTIONS = [
  { name: "amber", hex: "#E6BA62", label: "Gold" },
  { name: "sky", hex: "#67C7E4", label: "Sky" },
  { name: "rose", hex: "#F2A79A", label: "Coral" },
  { name: "emerald", hex: "#8FD1A2", label: "Mint" },
  { name: "purple", hex: "#C5B4E3", label: "Lavender" },
];

const REMINDER_OPTIONS = [
  { label: "Off", value: "" },
  { label: "Morning · 08:00 AM", value: "08:00 AM" },
  { label: "Noon · 12:00 PM", value: "12:00 PM" },
  { label: "Evening · 07:00 PM", value: "07:00 PM" },
  { label: "Night · 10:00 PM", value: "10:00 PM" },
];

const DAYS = [
  { label: "M", value: 1 },
  { label: "T", value: 2 },
  { label: "W", value: 3 },
  { label: "T", value: 4 },
  { label: "F", value: 5 },
  { label: "S", value: 6 },
  { label: "S", value: 0 },
];

function NewHabitPageContent() {
  const router = useRouter();
  const addHabitMutation = useAddHabit();

  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [emoji, setEmoji] = useState("🎯");
  const [iconName, setIconName] = useState("Target");
  const [color, setColor] = useState("sky");
  const [repeatType, setRepeatType] = useState<"daily" | "custom">("daily");
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5]);
  const [reminderTime, setReminderTime] = useState("");
  const [trackTarget, setTrackTarget] = useState(false);
  const [goalTarget, setGoalTarget] = useState("");
  const [goalUnit, setGoalUnit] = useState("");

  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isRepeatOpen, setIsRepeatOpen] = useState(false);
  const [isReminderOpen, setIsReminderOpen] = useState(false);

  const canSave = title.trim().length > 0 && !addHabitMutation.isPending;

  const toggleDay = (d: number) => {
    soundFX.playPop();
    setDaysOfWeek((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const handleSave = async () => {
    if (!canSave) return;
    soundFX.playCompleteChime();
    soundFX.vibrate(20);
    try {
      await addHabitMutation.mutateAsync({
        title: title.trim(),
        icon: iconName,
        color,
        frequency: {
          type: repeatType,
          targetPerDay: 1,
          ...(repeatType === "custom" ? { daysOfWeek } : {}),
        },
        reminderTime: reminderTime || undefined,
        allowGraceSkip: true,
        isGoalStyle: trackTarget && Boolean(goalTarget),
        goalTarget: trackTarget && goalTarget ? Number(goalTarget) : undefined,
        goalUnit: trackTarget && goalUnit ? goalUnit.trim() : undefined,
      } as any);

      if (why.trim() && typeof window !== "undefined") {
        try {
          const map = JSON.parse(localStorage.getItem("invictus_habit_whys") || "{}");
          map[title.trim().toLowerCase()] = why.trim();
          localStorage.setItem("invictus_habit_whys", JSON.stringify(map));
        } catch {}
      }

      strobiToast.habits(`Added "${title.trim()}"`);
      router.push("/goals");
    } catch {
      strobiToast.error("Couldn't save habit. Try again.");
    }
  };

  const repeatSummary =
    repeatType === "daily"
      ? "Every day"
      : `${daysOfWeek.length} days / wk`;

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-sky)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[600px] px-5 pt-4 space-y-6">
        {/* Top Bar (Stitch New Routine exact) */}
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.back();
            }}
            aria-label="Close"
            className="size-11 rounded-full bg-white flex items-center justify-center shadow-[0_2px_8px_rgba(23,21,19,0.06)] active:scale-95 transition-transform cursor-pointer"
          >
            <X className="size-5 text-[#1B1917] stroke-[2.4]" />
          </button>

          <span className="text-[15.5px] font-medium text-[#1B1917]/75">
            New habit
          </span>

          <button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className={cn(
              "h-11 px-5 rounded-full text-[14.5px] font-semibold transition-all cursor-pointer",
              canSave
                ? "bg-[#1B1917] text-white active:scale-95"
                : "bg-white/60 text-[#1B1917]/40 cursor-not-allowed"
            )}
          >
            {addHabitMutation.isPending ? "Saving…" : "Save"}
          </button>
        </header>

        {/* Sticker Picker + Display Name Input */}
        <section className="flex items-center gap-4 pt-1">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setIsEmojiOpen(true);
            }}
            aria-label="Choose a sticker"
            className="size-[76px] rounded-[22px] border-2 border-dashed border-[#1B1917]/35 bg-white/55 hover:bg-white/80 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <span className="text-[38px] leading-none drop-shadow-[0_2px_4px_rgba(23,21,19,0.12)] select-none">
              {emoji}
            </span>
          </button>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Name it"
            autoFocus
            className="flex-1 min-w-0 bg-transparent font-heading text-[44px] sm:text-[50px] leading-none tracking-[-0.02em] text-[#1B1917] placeholder:text-[#1B1917]/35 outline-none"
          />
        </section>

        {/* Why this habit? */}
        <section className="space-y-2">
          <label htmlFor="habit-why" className="block text-[15px] font-semibold text-[#1B1917]">
            Why this habit?
          </label>
          <input
            id="habit-why"
            type="text"
            value={why}
            onChange={(e) => setWhy(e.target.value)}
            placeholder="Feel sharper every morning"
            className="w-full h-13 rounded-[18px] bg-white px-4 text-[15px] font-medium text-[#1B1917] placeholder:text-[#8E877E] outline-none shadow-[0_2px_8px_rgba(23,21,19,0.04)] focus:ring-2 focus:ring-[#1B1917]/15"
          />
          <p className="text-[12.5px] font-medium text-[#1B1917]/65">
            On days it&apos;s hard to start, we&apos;ll remind you of this.
          </p>
        </section>

        {/* Grouped Settings Card */}
        <section className="rounded-[24px] bg-white divide-y divide-[#F0ECE6] shadow-[0_2px_10px_rgba(23,21,19,0.04)] overflow-hidden">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setIsRepeatOpen(true);
            }}
            className="w-full px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-[#FAF7F2]/60 transition-colors"
          >
            <span className="text-[15.5px] font-medium text-[#1B1917]">Repeat</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2EEE8] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#1B1917]">
              <span>{repeatSummary}</span>
              <ChevronDown className="size-3.5 stroke-[2.4]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              setIsReminderOpen(true);
            }}
            className="w-full px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-[#FAF7F2]/60 transition-colors"
          >
            <span className="text-[15.5px] font-medium text-[#1B1917]">Reminder</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2EEE8] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#1B1917]">
              <span>{reminderTime || "Off"}</span>
              <ChevronDown className="size-3.5 stroke-[2.4]" />
            </span>
          </button>

          <div className="px-5 py-4 flex items-center justify-between">
            <span className="text-[15.5px] font-medium text-[#1B1917]">Accent</span>
            <div className="flex items-center gap-2">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  aria-label={c.label}
                  onClick={() => {
                    soundFX.playPop();
                    setColor(c.name);
                  }}
                  style={{ backgroundColor: c.hex }}
                  className={cn(
                    "size-7 rounded-full transition-transform cursor-pointer flex items-center justify-center",
                    color === c.name ? "ring-2 ring-offset-2 ring-[#1B1917] scale-110" : "opacity-80 hover:opacity-100"
                  )}
                >
                  {color === c.name && <Check className="size-3.5 text-[#1B1917] stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Optional Target */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold text-[#1B1917]">Daily target</span>
            <button
              type="button"
              onClick={() => {
                soundFX.playPop();
                setTrackTarget((v) => !v);
              }}
              className="text-[13px] font-semibold text-[#1B1917]/75 underline underline-offset-4 cursor-pointer"
            >
              {trackTarget ? "Remove" : "+ Add target"}
            </button>
          </div>

          {trackTarget && (
            <div className="rounded-[24px] bg-white p-4 flex gap-2.5 shadow-[0_2px_8px_rgba(23,21,19,0.04)]">
              <input
                type="number"
                inputMode="numeric"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="15"
                className="w-28 h-11 rounded-[14px] bg-[#F7F4EF] px-3.5 text-[15px] font-semibold text-[#1B1917] outline-none"
              />
              <input
                type="text"
                value={goalUnit}
                onChange={(e) => setGoalUnit(e.target.value)}
                placeholder="pages, min, ml…"
                className="flex-1 h-11 rounded-[14px] bg-[#F7F4EF] px-3.5 text-[15px] font-medium text-[#1B1917] outline-none"
              />
            </div>
          )}
        </section>

        {/* Bottom Primary CTA */}
        <button
          type="button"
          disabled={!canSave}
          onClick={handleSave}
          className={cn(
            "w-full h-14 rounded-full text-[16px] font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer",
            canSave
              ? "bg-[#1B1917] text-white active:scale-[0.98]"
              : "bg-white/60 text-[#1B1917]/40 cursor-not-allowed"
          )}
        >
          <Plus className="size-5 stroke-[2.5]" />
          <span>{addHabitMutation.isPending ? "Saving habit…" : "Create habit"}</span>
        </button>
      </div>

      {/* Sticker / Emoji Picker Sheet */}
      <BottomSheet open={isEmojiOpen} onOpenChange={setIsEmojiOpen} title="Choose a sticker">
        <div className="space-y-4 py-1 max-h-[60vh] overflow-y-auto">
          {EMOJI_GROUPS.map((group) => (
            <div key={group.label} className="space-y-2">
              <p className="text-[12.5px] font-semibold text-[#57524C]">{group.label}</p>
              <div className="grid grid-cols-6 gap-2">
                {group.items.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      soundFX.playPop();
                      setEmoji(item);
                      setIsEmojiOpen(false);
                    }}
                    className={cn(
                      "aspect-square rounded-[16px] flex items-center justify-center text-[26px] cursor-pointer transition-transform active:scale-90",
                      emoji === item ? "bg-[#E3F5FC] ring-2 ring-[#1B1917]" : "bg-[#F7F4EF] hover:bg-[#EFEBE4]"
                    )}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </BottomSheet>

      {/* Repeat Sheet */}
      <BottomSheet open={isRepeatOpen} onOpenChange={setIsRepeatOpen} title="Repeat schedule">
        <div className="space-y-4 py-1">
          <div className="grid grid-cols-2 gap-2">
            {(["daily", "custom"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  soundFX.playPop();
                  setRepeatType(type);
                }}
                className={cn(
                  "h-12 rounded-full text-[14px] font-semibold cursor-pointer",
                  repeatType === type ? "bg-[#1B1917] text-white" : "bg-[#F2EEE8] text-[#1B1917]"
                )}
              >
                {type === "daily" ? "Every day" : "Custom days"}
              </button>
            ))}
          </div>

          {repeatType === "custom" && (
            <div className="grid grid-cols-7 gap-1.5">
              {DAYS.map((d) => {
                const active = daysOfWeek.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDay(d.value)}
                    className={cn(
                      "aspect-square rounded-full text-[13.5px] font-semibold cursor-pointer",
                      active ? "bg-[#1B1917] text-white" : "bg-[#F2EEE8] text-[#57524C]"
                    )}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsRepeatOpen(false)}
            className="w-full h-12 rounded-full bg-[#1B1917] text-white text-[14.5px] font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </BottomSheet>

      {/* Reminder Sheet */}
      <BottomSheet open={isReminderOpen} onOpenChange={setIsReminderOpen} title="Reminder time">
        <div className="divide-y divide-[#F0ECE6] py-1">
          {REMINDER_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => {
                soundFX.playPop();
                setReminderTime(opt.value);
                setIsReminderOpen(false);
              }}
              className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[15px] font-medium text-[#1B1917]">{opt.label}</span>
              {reminderTime === opt.value && <Check className="size-4 text-[#1B1917] stroke-[2.6]" />}
            </button>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}

export default function NewHabitPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--pastel-sky)]" />}>
      <NewHabitPageContent />
    </Suspense>
  );
}

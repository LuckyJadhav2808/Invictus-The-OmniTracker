"use client";

import { sendNativeNotification } from "@/lib/utils/notifications";
import { toast } from "sonner";

export interface ReminderConfig {
  dailySummaryEnabled: boolean;
  dailySummaryTime: string; // "HH:mm", e.g. "08:30"
  moneyEnabled: boolean;
  moneyTime: string; // "HH:mm", e.g. "20:00"
  habitsEnabled: boolean;
  habitsTime: string; // "HH:mm", e.g. "21:00"
  soundEnabled: boolean;
}

const STORAGE_KEY = "invictus_reminder_config";
const LAST_TRIGGERED_KEY = "invictus_last_triggered_reminders";

export const DEFAULT_REMINDER_CONFIG: ReminderConfig = {
  dailySummaryEnabled: false,
  dailySummaryTime: "08:30",
  moneyEnabled: false,
  moneyTime: "20:00",
  habitsEnabled: false,
  habitsTime: "21:00",
  soundEnabled: true,
};

export function getReminderConfig(): ReminderConfig {
  if (typeof window === "undefined") return DEFAULT_REMINDER_CONFIG;
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return DEFAULT_REMINDER_CONFIG;
  try {
    return { ...DEFAULT_REMINDER_CONFIG, ...JSON.parse(data) };
  } catch {
    return DEFAULT_REMINDER_CONFIG;
  }
}

export function saveReminderConfig(config: ReminderConfig) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

/**
 * Normalizes "08:00 AM", "7:30 PM", or "20:00" to 24-hour "HH:mm".
 */
export function normalizeTo24Hour(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  const s = raw.trim().toUpperCase();
  const m24 = s.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const h = Number(m24[1]);
    const m = Number(m24[2]);
    if (h >= 0 && h < 24 && m >= 0 && m < 60) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  }
  const m12 = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (m12) {
    let h = Number(m12[1]);
    const m = Number(m12[2]);
    const period = m12[3];
    if (period === "PM" && h < 12) h += 12;
    if (period === "AM" && h === 12) h = 0;
    if (h >= 0 && h < 24 && m >= 0 && m < 60) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  }
  return null;
}

/**
 * Builds a concise, human-friendly dynamic daily summary from real local data.
 */
export function buildDynamicDailySummary(todayDateStr: string): { title: string; body: string } {
  let pendingTasks = 0;
  let pendingHabits = 0;

  if (typeof window !== "undefined") {
    try {
      const tasksRaw = localStorage.getItem("invictus_tasks_db");
      if (tasksRaw) {
        const tasks = JSON.parse(tasksRaw) as Array<{ status?: string; dueDate?: string }>;
        if (Array.isArray(tasks)) {
          pendingTasks = tasks.filter(
            (t) => t.status !== "completed" && (!t.dueDate || t.dueDate <= todayDateStr)
          ).length;
        }
      }
    } catch {}

    try {
      const habitsRaw = localStorage.getItem("invictus_habits");
      const logsRaw = localStorage.getItem("invictus_habit_logs");
      if (habitsRaw) {
        const habits = JSON.parse(habitsRaw) as Array<{ id: string; archived?: boolean }>;
        const logs = logsRaw
          ? (JSON.parse(logsRaw) as Array<{ habitId: string; date?: string; completed?: boolean }>)
          : [];
        const doneIds = new Set(
          logs.filter((l) => l.date === todayDateStr && l.completed !== false).map((l) => l.habitId)
        );
        pendingHabits = habits.filter((h) => !h.archived && !doneIds.has(h.id)).length;
      }
    } catch {}
  }

  const parts: string[] = [];
  if (pendingTasks > 0) parts.push(`${pendingTasks} ${pendingTasks === 1 ? "task" : "tasks"}`);
  if (pendingHabits > 0) parts.push(`${pendingHabits} ${pendingHabits === 1 ? "habit" : "habits"}`);

  if (parts.length === 0) {
    return {
      title: "Today is clear",
      body: "Nothing urgent left. Enjoy your day.",
    };
  }

  return {
    title: "Today's plan",
    body: `${parts.join(" and ")} waiting for you today.`,
  };
}

async function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") await ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {}
}

let schedulerInterval: ReturnType<typeof setInterval> | null = null;

export function initReminderScheduler() {
  if (typeof window === "undefined") return;
  if (schedulerInterval) clearInterval(schedulerInterval);

  const checkAndTrigger = async () => {
    const config = getReminderConfig();
    const now = new Date();
    const currentTimeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const todayDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    let lastTriggered: Record<string, string> = {};
    try {
      const stored = localStorage.getItem(LAST_TRIGGERED_KEY);
      if (stored) lastTriggered = JSON.parse(stored);
    } catch {}

    const triggerOnce = async (key: string, title: string, body: string, url: string) => {
      if (lastTriggered[key]) return;
      lastTriggered[key] = new Date().toISOString();
      localStorage.setItem(LAST_TRIGGERED_KEY, JSON.stringify(lastTriggered));

      if (config.soundEnabled) playNotificationChime();
      toast.info(title, {
        description: body,
        action: {
          label: "Open",
          onClick: () => {
            window.location.href = url;
          },
        },
      });
      await sendNativeNotification(title, body, url);
    };

    // 1. Dynamic Daily Summary
    if (config.dailySummaryEnabled && config.dailySummaryTime === currentTimeStr) {
      const summary = buildDynamicDailySummary(todayDateStr);
      await triggerOnce(`summary_${todayDateStr}`, summary.title, summary.body, "/today");
    }

    // 2. Daily Expense Check-in
    if (config.moneyEnabled && config.moneyTime === currentTimeStr) {
      await triggerOnce(
        `money_${todayDateStr}_${currentTimeStr}`,
        "Log today's spending",
        "Add any expenses so your daily budget stays accurate.",
        "/money"
      );
    }

    // 3. Daily Habits Check-in
    if (config.habitsEnabled && config.habitsTime === currentTimeStr) {
      const summary = buildDynamicDailySummary(todayDateStr);
      await triggerOnce(
        `habits_${todayDateStr}_${currentTimeStr}`,
        "Habit check-in",
        summary.body,
        "/goals"
      );
    }

    // 4. Per-Habit Reminders
    try {
      const habitsRaw = localStorage.getItem("invictus_habits");
      if (habitsRaw) {
        const habits = JSON.parse(habitsRaw) as Array<{
          id: string;
          title: string;
          reminderTime?: string;
          archived?: boolean;
        }>;
        for (const h of habits) {
          if (h.archived || !h.reminderTime) continue;
          const norm = normalizeTo24Hour(h.reminderTime);
          if (norm === currentTimeStr) {
            await triggerOnce(
              `habit_${h.id}_${todayDateStr}`,
              h.title,
              "Time for your habit.",
              "/goals"
            );
          }
        }
      }
    } catch {}

    // 5. Per-Task Reminders
    try {
      const tasksRaw = localStorage.getItem("invictus_tasks_db");
      if (tasksRaw) {
        const tasks = JSON.parse(tasksRaw) as Array<{
          id: string;
          title: string;
          status?: string;
          dueDate?: string;
          reminderTime?: string;
        }>;
        for (const t of tasks) {
          if (t.status === "completed" || !t.reminderTime) continue;
          if (t.dueDate && t.dueDate > todayDateStr) continue;
          const norm = normalizeTo24Hour(t.reminderTime);
          if (norm === currentTimeStr) {
            await triggerOnce(
              `task_${t.id}_${todayDateStr}`,
              t.title,
              "Task reminder for today.",
              `/tasks/${t.id}`
            );
          }
        }
      }
    } catch {}

    // 6. Debt Due Date Reminders (once per day)
    try {
      const localDebtsStr = localStorage.getItem("invictus_debts");
      if (localDebtsStr) {
        const localDebts = JSON.parse(localDebtsStr) as Array<{
          id: string;
          status: string;
          dueDate: string;
          type: string;
          amount: number;
          personName: string;
        }>;
        for (const debt of localDebts) {
          if (debt.status === "pending" && debt.dueDate === todayDateStr) {
            const title =
              debt.type === "lent"
                ? `Collect ₹${debt.amount} from ${debt.personName}`
                : `Pay ₹${debt.amount} to ${debt.personName}`;
            const body = "Due today. Tap to settle.";
            await triggerOnce(`debt_${debt.id}_${todayDateStr}`, title, body, "/money/splits");
          }
        }
      }
    } catch {}
  };

  checkAndTrigger().catch(() => {});
  schedulerInterval = setInterval(checkAndTrigger, 30 * 1000);
}

"use client";

import React from "react";
import { toast, type ExternalToast } from "sonner";
import { useUIStore } from "@/store/ui-store";
import { soundFX } from "@/components/shared/SoundFX";
import {
  StrobiToastCard,
  type StrobiToastTone,
  type StrobiToastAction,
} from "@/components/mascot/StrobiToastCard";
import type { StrobiState } from "@/components/mascot/StrobiCompanion";
import type { MascotExpression } from "@/store/mascot-store";

export { toast };

export type StrobiPageContext = "today" | "habits" | "tasks" | "money" | "general";

export interface ToastOptions extends ExternalToast {
  description?: string;
  duration?: number;
  playfulMsg?: string;
  dedupeKey?: string;
  skipDedupe?: boolean;
}

export interface StrobiToastOptions extends ToastOptions {
  quip?: string;
  gear?: "gladiator" | "fitness" | "tasks" | "study" | "money" | "none";
  expression?: "happy" | "fire" | "focus" | "celebrate" | "wink";
}

// In-memory cache for rapid toast deduplication
const recentToasts = new Map<string, number>();
const DEDUPE_COOLDOWN_MS = 1200;

export function isDuplicateToast(key: string, cooldown = DEDUPE_COOLDOWN_MS): boolean {
  const now = Date.now();
  const lastTime = recentToasts.get(key);
  if (lastTime && now - lastTime < cooldown) {
    return true;
  }
  recentToasts.set(key, now);

  if (recentToasts.size > 60) {
    for (const [k, t] of recentToasts.entries()) {
      if (now - t > 10000) recentToasts.delete(k);
    }
  }
  return false;
}

export const STROBI_PAGE_QUIPS: Record<StrobiPageContext, string[]> = {
  today: [
    "One day at a time. Conquering the day!",
    "All objectives logged! Momentum is unstoppable.",
    "Gladiator mindset active! Strobi is proud",
  ],
  habits: [
    "Habit locked in! Streak blazing",
    "Consistency beats intensity every single time.",
    "Identity shift in progress! Keep stacking wins",
  ],
  tasks: [
    "Task conquered! Flow state unlocked",
    "High priority down. The queue yields to you!",
    "One win closer to the bigger vision",
  ],
  money: [
    "Expense tracked! Financial clarity is freedom",
    "Disciplined spend! Budget buffer is intact.",
    "Every tracked rupee compounds into peace of mind",
  ],
  general: [
    "Action captured! Invictus has your back",
    "Locked and loaded! Steady execution",
  ],
};

function mapExpressionToStrobi(
  expr?: "happy" | "fire" | "focus" | "celebrate" | "wink"
): { state?: StrobiState; expression?: MascotExpression } {
  switch (expr) {
    case "fire":
      return { state: "fire", expression: "fire" };
    case "focus":
      return { state: "focus", expression: "scholar" };
    case "celebrate":
      return { state: "celebrate", expression: "joy" };
    case "wink":
      return { state: "idle", expression: "wink" };
    case "happy":
      return { state: "idle", expression: "joy" };
    default:
      return {};
  }
}

function normalizeAction(action: ExternalToast["action"]): StrobiToastAction | undefined {
  if (
    action &&
    typeof action === "object" &&
    "label" in action &&
    typeof action.label === "string" &&
    "onClick" in action &&
    typeof action.onClick === "function"
  ) {
    return {
      label: action.label,
      onClick: action.onClick as StrobiToastAction["onClick"],
    };
  }
  return undefined;
}

function renderStrobiToast(params: {
  id?: string | number;
  title: string;
  description?: string;
  quip?: string;
  tone: StrobiToastTone;
  gear?: StrobiToastOptions["gear"];
  expression?: StrobiToastOptions["expression"];
  duration?: number;
  action?: ExternalToast["action"];
}) {
  const mapped = mapExpressionToStrobi(params.expression);
  const normalizedAction = normalizeAction(params.action);

  return toast.custom(
    (toastId) =>
      React.createElement(StrobiToastCard, {
        toastId,
        title: params.title,
        description: params.description,
        quip: params.quip,
        tone: params.tone,
        gear: params.gear,
        state: mapped.state,
        expression: mapped.expression,
        action: normalizedAction,
      }),
    {
      id: params.id,
      duration: params.duration ?? 3000,
    }
  );
}

/**
 * Dynamically classifies action context using NLP heuristics and on-device Transformers
 * to synthesize a companion quip tailored to the specific user accomplishment.
 */
export async function getDynamicStrobiQuip(
  actionText: string,
  pageContext: StrobiPageContext = "general"
): Promise<{
  quip: string;
  expression: "happy" | "fire" | "focus" | "celebrate" | "wink";
  gear: "gladiator" | "fitness" | "tasks" | "study" | "money" | "none";
}> {
  const lower = (actionText || "").toLowerCase();

  // Tier 1: Fast deterministic keyword patterns (0ms response)
  if (
    lower.includes("gym") ||
    lower.includes("workout") ||
    lower.includes("run") ||
    lower.includes("bench") ||
    lower.includes("squat") ||
    lower.includes("exercise") ||
    lower.includes("pushup") ||
    lower.includes("cardio")
  ) {
    return {
      quip: "Iron sharpens iron! Hypertrophy locked in 💪",
      expression: "fire",
      gear: "fitness",
    };
  }

  if (
    lower.includes("study") ||
    lower.includes("read") ||
    lower.includes("exam") ||
    lower.includes("chapter") ||
    lower.includes("code") ||
    lower.includes("dev") ||
    lower.includes("deploy") ||
    lower.includes("auth") ||
    lower.includes("algorithm")
  ) {
    return {
      quip: "Deep work focus locked! Knowledge compounds ⚡",
      expression: "focus",
      gear: "study",
    };
  }

  if (
    lower.includes("save") ||
    lower.includes("invest") ||
    lower.includes("budget") ||
    lower.includes("salary") ||
    lower.includes("income") ||
    lower.includes("dividend") ||
    lower.includes("frugal")
  ) {
    return {
      quip: "Wealth discipline! Strobi salutes your financial buffer 💰",
      expression: "celebrate",
      gear: "money",
    };
  }

  if (
    lower.includes("water") ||
    lower.includes("hydrate") ||
    lower.includes("sleep") ||
    lower.includes("meditat") ||
    lower.includes("walk")
  ) {
    return {
      quip: "Vitality recharged! Steady pacing builds endurance 🌱",
      expression: "happy",
      gear: "gladiator",
    };
  }

  // Tier 2: On-device Semantic Transformer fallback
  try {
    const { classifyMerchantSemantically } = await import("@/lib/ai/semantic-classifier");
    const categories = [
      { id: "fitness", name: "Gym Workout Fitness Running Exercise Sports", description: "physical training hypertrophy" },
      { id: "study", name: "Study Coding Programming Reading Deep Work", description: "cognitive intellect learning" },
      { id: "money", name: "Money Budget Savings Income Frugal Investment", description: "wealth finances accounts" },
      { id: "vitality", name: "Water Hydration Sleep Meditation Recovery", description: "health well-being habits" },
    ];
    const match = await classifyMerchantSemantically(actionText, categories);
    if (match) {
      if (match.categoryId === "fitness") {
        return { quip: "Peak physical drive! Streak is burning.", expression: "fire", gear: "fitness" };
      }
      if (match.categoryId === "study") {
        return { quip: "Cognitive victory! Deep flow state achieved.", expression: "focus", gear: "tasks" };
      }
      if (match.categoryId === "money") {
        return { quip: "Disciplined capital allocation! Buffer secured.", expression: "celebrate", gear: "money" };
      }
      if (match.categoryId === "vitality") {
        return { quip: "Recovery protocol active! Ready for tomorrow.", expression: "happy", gear: "gladiator" };
      }
    }
  } catch {
    // Fall back silently to page context
  }

  // Tier 3: Contextual page quips
  const pool = STROBI_PAGE_QUIPS[pageContext] || STROBI_PAGE_QUIPS.general;
  const quip = pool[Math.floor(Math.random() * pool.length)];
  return {
    quip,
    expression: "happy",
    gear:
      pageContext === "money"
        ? "money"
        : pageContext === "habits"
        ? "fitness"
        : pageContext === "tasks"
        ? "tasks"
        : "gladiator",
  };
}

/**
 * Strobi Toast: Warm minimal speech-bubble messages from Strobi with audio & haptics
 */
export const strobiToast = {
  today: (title: string, opts?: StrobiToastOptions) => {
    const key = `today:${opts?.dedupeKey || title}`;
    if (!opts?.skipDedupe && isDuplicateToast(key)) return;

    soundFX.playPop();
    soundFX.vibrate(15);
    return renderStrobiToast({
      id: opts?.id,
      title,
      description: opts?.description,
      quip: opts?.quip || "One calm step at a time.",
      tone: "today",
      gear: opts?.gear,
      expression: opts?.expression,
      duration: opts?.duration || 3000,
      action: opts?.action,
    });
  },

  habits: (title: string, opts?: StrobiToastOptions) => {
    const key = `habits:${opts?.dedupeKey || title}`;
    if (!opts?.skipDedupe && isDuplicateToast(key)) return;

    soundFX.playPop();
    soundFX.vibrate([15, 25]);
    return renderStrobiToast({
      id: opts?.id,
      title,
      description: opts?.description,
      quip: opts?.quip || "Streak momentum building.",
      tone: "habits",
      gear: opts?.gear,
      expression: opts?.expression,
      duration: opts?.duration || 3000,
      action: opts?.action,
    });
  },

  tasks: (title: string, opts?: StrobiToastOptions) => {
    const key = `tasks:${opts?.dedupeKey || title}`;
    if (!opts?.skipDedupe && isDuplicateToast(key)) return;

    soundFX.playPop();
    soundFX.vibrate(20);
    return renderStrobiToast({
      id: opts?.id,
      title,
      description: opts?.description,
      quip: opts?.quip || "Queue moving smoothly.",
      tone: "tasks",
      gear: opts?.gear,
      expression: opts?.expression,
      duration: opts?.duration || 3000,
      action: opts?.action,
    });
  },

  money: (title: string, opts?: StrobiToastOptions) => {
    const key = `money:${opts?.dedupeKey || title}`;
    if (!opts?.skipDedupe && isDuplicateToast(key)) return;

    soundFX.playPop();
    soundFX.vibrate([20, 40]);
    return renderStrobiToast({
      id: opts?.id,
      title,
      description: opts?.description,
      quip: opts?.quip || "Logged in your daily pace.",
      tone: "money",
      gear: opts?.gear,
      expression: opts?.expression,
      duration: opts?.duration || 3000,
      action: opts?.action,
    });
  },

  success: (title: string, opts?: StrobiToastOptions) => {
    const key = `success:${opts?.dedupeKey || title}`;
    if (!opts?.skipDedupe && isDuplicateToast(key)) return;

    soundFX.playPop();
    soundFX.vibrate(15);
    return renderStrobiToast({
      id: opts?.id,
      title,
      description: opts?.description,
      quip: opts?.quip,
      tone: "success",
      gear: opts?.gear,
      expression: opts?.expression,
      duration: opts?.duration || 2800,
      action: opts?.action,
    });
  },

  error: (title: string, opts?: StrobiToastOptions) => {
    const key = `error:${opts?.dedupeKey || title}`;
    if (!opts?.skipDedupe && isDuplicateToast(key)) return;

    soundFX.play("error");
    soundFX.vibrate([40, 60, 40]);
    return renderStrobiToast({
      id: opts?.id,
      title,
      description: opts?.description || "Give it another try in a moment.",
      quip: opts?.quip,
      tone: "error",
      gear: opts?.gear,
      expression: opts?.expression,
      duration: opts?.duration || 3400,
      action: opts?.action,
    });
  },

  dynamic: (
    title: string,
    actionText: string,
    pageContext: StrobiPageContext = "general",
    opts?: StrobiToastOptions
  ) => {
    const key = `dyn:${opts?.dedupeKey || title}`;
    if (!opts?.skipDedupe && isDuplicateToast(key)) return;

    soundFX.playPop();
    soundFX.vibrate(15);

    const tone: StrobiToastTone =
      pageContext === "money"
        ? "money"
        : pageContext === "habits"
        ? "habits"
        : pageContext === "tasks"
        ? "tasks"
        : "today";

    const toastId = renderStrobiToast({
      id: opts?.id,
      title,
      description: opts?.description || "Got it.",
      tone,
      gear: opts?.gear,
      expression: opts?.expression,
      duration: opts?.duration || 3000,
      action: opts?.action,
    });

    getDynamicStrobiQuip(actionText, pageContext)
      .then(({ quip, gear, expression }) => {
        renderStrobiToast({
          id: toastId,
          title,
          description: opts?.description,
          quip,
          tone,
          gear,
          expression,
          duration: opts?.duration || 3000,
          action: opts?.action,
        });
      })
      .catch(() => {});

    return toastId;
  },

  promise: toast.promise,
  dismiss: toast.dismiss,
};

/**
 * Backward-compatible showToast helper (routes through Strobi speech bubbles)
 */
export const showToast = {
  success: (msg: string, opts?: ToastOptions | string) => {
    const isPlayful = useUIStore.getState().playfulToastsEnabled;
    const description = typeof opts === "object" ? opts.description : undefined;
    const playfulMsg = typeof opts === "object" ? opts.playfulMsg : typeof opts === "string" ? opts : undefined;
    const action = typeof opts === "object" ? opts.action : undefined;
    const duration = typeof opts === "object" ? opts.duration : 2800;

    const key = `st:success:${msg}`;
    if (isDuplicateToast(key)) return;

    const finalTitle = isPlayful && playfulMsg ? playfulMsg : msg;
    strobiToast.success(finalTitle, {
      description,
      duration,
      action,
      skipDedupe: true,
    });
  },

  error: (msg: string, opts?: ToastOptions | string) => {
    const isPlayful = useUIStore.getState().playfulToastsEnabled;
    const description = typeof opts === "object" ? opts.description : undefined;
    const playfulMsg = typeof opts === "object" ? opts.playfulMsg : typeof opts === "string" ? opts : undefined;
    const action = typeof opts === "object" ? opts.action : undefined;
    const duration = typeof opts === "object" ? opts.duration : 3200;

    const key = `st:error:${msg}`;
    if (isDuplicateToast(key)) return;

    const finalTitle = isPlayful && playfulMsg ? playfulMsg : msg;
    strobiToast.error(finalTitle, {
      description,
      duration,
      action,
      skipDedupe: true,
    });
  },

  info: (msg: string, opts?: ToastOptions | string) => {
    const isPlayful = useUIStore.getState().playfulToastsEnabled;
    const description = typeof opts === "object" ? opts.description : undefined;
    const playfulMsg = typeof opts === "object" ? opts.playfulMsg : typeof opts === "string" ? opts : undefined;
    const action = typeof opts === "object" ? opts.action : undefined;
    const duration = typeof opts === "object" ? opts.duration : 2800;

    const key = `st:info:${msg}`;
    if (isDuplicateToast(key)) return;

    const finalTitle = isPlayful && playfulMsg ? playfulMsg : msg;
    renderStrobiToast({
      title: finalTitle,
      description,
      tone: "info",
      duration,
      action,
    });
  },

  warning: (msg: string, opts?: ToastOptions | string) => {
    const isPlayful = useUIStore.getState().playfulToastsEnabled;
    const description = typeof opts === "object" ? opts.description : undefined;
    const playfulMsg = typeof opts === "object" ? opts.playfulMsg : typeof opts === "string" ? opts : undefined;
    const action = typeof opts === "object" ? opts.action : undefined;
    const duration = typeof opts === "object" ? opts.duration : 2600;

    const key = `st:warning:${msg}`;
    if (isDuplicateToast(key)) return;

    const finalTitle = isPlayful && playfulMsg ? playfulMsg : msg;
    renderStrobiToast({
      title: finalTitle,
      description,
      tone: "warning",
      duration,
      action,
    });
  },
};

// Global telemetry bridge for automated testing and browser inspections
if (typeof window !== "undefined") {
  (window as unknown as { __showToast?: typeof showToast; __strobiToast?: typeof strobiToast }).__showToast = showToast;
  (window as unknown as { __showToast?: typeof showToast; __strobiToast?: typeof strobiToast }).__strobiToast = strobiToast;
}

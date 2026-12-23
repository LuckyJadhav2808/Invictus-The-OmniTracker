import {
  Dumbbell,
  Utensils,
  Droplet,
  Receipt,
  Users,
  CheckCircle2,
  CheckSquare,
  FolderKanban,
  LayoutGrid,
  Columns3,
  SlidersHorizontal,
  PieChart,
  type LucideIcon,
} from "lucide-react";

export interface ContextQuickAction {
  id: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  bgClass: string;
  textClass: string;
  borderClass: string;
  shortcut?: string;
  onClick: () => void;
}

/**
 * Single source of truth for context-aware quick actions per route.
 * Consumed by both Mobile HalfFlowerMenu and DesktopQuickActionsBar.
 */
export function getContextQuickActions(
  pathname: string,
  navigate?: (href: string) => void
): ContextQuickAction[] {
  const go = (href: string) => {
    if (navigate) {
      navigate(href);
    } else if (typeof window !== "undefined") {
      window.location.assign(href);
    }
  };

  if (pathname.startsWith("/goals")) {
    return [
      {
        id: "log-water",
        label: "Log Water",
        shortLabel: "Water",
        icon: Droplet,
        bgClass: "bg-[#67C7E4]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        onClick: () => go("/goals/water"),
      },
      {
        id: "log-meal",
        label: "Log Meal",
        shortLabel: "Meal",
        icon: Utensils,
        bgClass: "bg-[#8FD1A2]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        onClick: () => go("/goals/nutrition"),
      },
      {
        id: "new-habit",
        label: "New Habit",
        shortLabel: "Habit",
        icon: CheckSquare,
        bgClass: "bg-[#F2A79A]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        onClick: () => go("/goals/new"),
      },
      {
        id: "log-workout",
        label: "Log Workout",
        shortLabel: "Gym",
        icon: Dumbbell,
        bgClass: "bg-[#E6BA62]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        onClick: () => go("/goals/gym"),
      },
    ];
  }

  if (pathname.startsWith("/money")) {
    return [
      {
        id: "new-expense",
        label: "Log Expense",
        shortLabel: "Expense",
        icon: Receipt,
        bgClass: "bg-[#8FD1A2]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        shortcut: "⌘E",
        onClick: () => go("/money/new"),
      },
      {
        id: "split-bill",
        label: "Who Owes Who",
        shortLabel: "Split/IOU",
        icon: Users,
        bgClass: "bg-[#67C7E4]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        onClick: () => go("/money/splits"),
      },
      {
        id: "daily-limit",
        label: "Daily Limit",
        shortLabel: "Limit",
        icon: SlidersHorizontal,
        bgClass: "bg-[#F3D87B]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        onClick: () => go("/money/allowance"),
      },
      {
        id: "money-budgets",
        label: "Budgets",
        shortLabel: "Budgets",
        icon: PieChart,
        bgClass: "bg-[#C5B4E3]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        onClick: () => go("/money/budgets"),
      },
    ];
  }

  if (pathname.startsWith("/tasks")) {
    return [
      {
        id: "new-task",
        label: "New Task",
        shortLabel: "Task",
        icon: CheckCircle2,
        bgClass: "bg-[#F2A79A]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        onClick: () => go("/tasks/new"),
      },
      {
        id: "new-project",
        label: "Projects",
        shortLabel: "Projects",
        icon: FolderKanban,
        bgClass: "bg-[#8FD1A2]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        onClick: () => go("/tasks/projects"),
      },
      {
        id: "tasks-kanban",
        label: "Kanban Board",
        shortLabel: "Kanban",
        icon: Columns3,
        bgClass: "bg-[#67C7E4]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        onClick: () => go("/tasks/kanban"),
      },
      {
        id: "tasks-matrix",
        label: "Eisenhower Matrix",
        shortLabel: "Matrix",
        icon: LayoutGrid,
        bgClass: "bg-[#C5B4E3]",
        textClass: "text-[#171513]",
        borderClass: "border-white",
        onClick: () => go("/tasks/matrix"),
      },
    ];
  }

  // Default: Today & general routes
  return [
    {
      id: "today-task",
      label: "New Task",
      shortLabel: "Task",
      icon: CheckCircle2,
      bgClass: "bg-[#F2A79A]",
      textClass: "text-[#171513]",
      borderClass: "border-white",
      onClick: () => go("/tasks/new"),
    },
    {
      id: "today-expense",
      label: "Log Expense",
      shortLabel: "Expense",
      icon: Receipt,
      bgClass: "bg-[#8FD1A2]",
      textClass: "text-[#171513]",
      borderClass: "border-white",
      shortcut: "⌘E",
      onClick: () => go("/money/new"),
    },
    {
      id: "today-water",
      label: "Quick Water",
      shortLabel: "Water",
      icon: Droplet,
      bgClass: "bg-[#67C7E4]",
      textClass: "text-[#171513]",
      borderClass: "border-white",
      onClick: () => go("/goals/water"),
    },
    {
      id: "today-habit",
      label: "New Habit",
      shortLabel: "Habit",
      icon: CheckSquare,
      bgClass: "bg-[#C5B4E3]",
      textClass: "text-[#171513]",
      borderClass: "border-white",
      onClick: () => go("/goals/new"),
    },
  ];
}

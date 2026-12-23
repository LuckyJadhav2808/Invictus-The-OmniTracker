"use client";

import { BottomSheet } from "./BottomSheet";
import { usePathname, useRouter } from "next/navigation";
import {
  CheckSquare,
  Dumbbell,
  Utensils,
  Droplet,
  Receipt,
  Users,
  ReceiptText,
  FileDown,
  CheckCircle2,
  FolderKanban,
  Kanban,
  Flame,
  ChevronRight,
} from "lucide-react";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";

export interface ActionItem {
  id: string;
  label: string;
  sublabel?: string;
  icon: React.ElementType;
  colorClass: string;
  onClick: () => void;
}

export interface ActionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customActions?: ActionItem[];
}

export function ActionSheet({
  open,
  onOpenChange,
  customActions,
}: ActionSheetProps) {
  const pathname = usePathname();
  const router = useRouter();

  const getContextActions = (): ActionItem[] => {
    if (customActions && customActions.length > 0) {
      return customActions;
    }

    if (pathname.startsWith("/money")) {
      return [
        {
          id: "new-expense",
          label: "Log Expense",
          icon: Receipt,
          colorClass: "bg-[var(--pastel-mint)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            router.push("/money/new");
          },
        },
        {
          id: "export-ledger",
          label: "Export Ledger",
          icon: FileDown,
          colorClass: "bg-[var(--pastel-gold)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            window.dispatchEvent(new CustomEvent("invictus:money-export"));
          },
        },
        {
          id: "split-bill",
          label: "Who Owes Who",
          icon: Users,
          colorClass: "bg-[var(--pastel-sky)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            router.push("/money/splits");
          },
        },
        {
          id: "open-ledger",
          label: "Daily Allowance",
          icon: ReceiptText,
          colorClass: "bg-[var(--pastel-lavender)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            router.push("/money/allowance");
          },
        },
      ];
    }

    if (pathname.startsWith("/goals")) {
      return [
        {
          id: "log-water",
          label: "Water Tracker",
          icon: Droplet,
          colorClass: "bg-[var(--pastel-sky)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            router.push("/goals/water");
          },
        },
        {
          id: "log-meal",
          label: "Log Meal",
          icon: Utensils,
          colorClass: "bg-[var(--pastel-mint)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            router.push("/goals/nutrition");
          },
        },
        {
          id: "new-habit",
          label: "New Habit",
          icon: CheckSquare,
          colorClass: "bg-[var(--pastel-gold)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            router.push("/goals/new");
          },
        },
        {
          id: "log-workout",
          label: "Log Workout",
          icon: Dumbbell,
          colorClass: "bg-[var(--pastel-coral)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            router.push("/goals/gym");
          },
        },
      ];
    }

    if (pathname.startsWith("/tasks")) {
      return [
        {
          id: "new-task",
          label: "New Task",
          icon: CheckCircle2,
          colorClass: "bg-[var(--pastel-coral)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            router.push("/tasks/new");
          },
        },
        {
          id: "new-project",
          label: "Projects",
          icon: Kanban,
          colorClass: "bg-[var(--pastel-mint)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            router.push("/tasks/projects");
          },
        },
        {
          id: "priority-matrix",
          label: "Eisenhower Matrix",
          icon: Flame,
          colorClass: "bg-[var(--pastel-gold)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            router.push("/tasks/matrix");
          },
        },
        {
          id: "kanban-board",
          label: "Kanban Board",
          icon: FolderKanban,
          colorClass: "bg-[var(--pastel-sky)] text-[#141210]",
          onClick: () => {
            onOpenChange(false);
            router.push("/tasks/kanban");
          },
        },
      ];
    }

    return [
      {
        id: "today-task",
        label: "New Task",
        icon: CheckCircle2,
        colorClass: "bg-[var(--pastel-coral)] text-[#141210]",
        onClick: () => {
          onOpenChange(false);
          router.push("/tasks/new");
        },
      },
      {
        id: "today-expense",
        label: "Log Expense",
        icon: Receipt,
        colorClass: "bg-[var(--pastel-mint)] text-[#141210]",
        onClick: () => {
          onOpenChange(false);
          router.push("/money/new");
        },
      },
      {
        id: "today-water",
        label: "Water Tracker",
        icon: Droplet,
        colorClass: "bg-[var(--pastel-sky)] text-[#141210]",
        onClick: () => {
          onOpenChange(false);
          router.push("/goals/water");
        },
      },
      {
        id: "today-habit",
        label: "New Habit",
        icon: CheckSquare,
        colorClass: "bg-[var(--pastel-gold)] text-[#141210]",
        onClick: () => {
          onOpenChange(false);
          router.push("/goals/new");
        },
      },
    ];
  };

  const actions = getContextActions();

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Quick Actions">
      <div className="space-y-2 py-1">
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              type="button"
              onClick={() => {
                soundFX.playPop();
                soundFX.vibrate(20);
                act.onClick();
              }}
              className="w-full p-3.5 rounded-[20px] bg-[#FAF7F2] dark:bg-[#262422] hover:bg-[#F3EFE8] dark:hover:bg-[#302D2A] transition-colors flex items-center gap-3.5 text-left cursor-pointer active:scale-[0.98]"
            >
              <div
                className={cn(
                  "size-10 rounded-[14px] flex items-center justify-center shrink-0",
                  act.colorClass
                )}
              >
                <Icon className="size-4.5 stroke-[2.2]" />
              </div>

              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-[14.5px] text-[#1B1917] dark:text-[#F4EFE6] truncate">
                  {act.label}
                </h4>
                {act.sublabel && (
                  <p className="text-[12px] text-[#57524C] dark:text-[#B3ACA2] truncate">
                    {act.sublabel}
                  </p>
                )}
              </div>

              <ChevronRight className="size-4 text-[#57524C] dark:text-[#B3ACA2] shrink-0" />
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}

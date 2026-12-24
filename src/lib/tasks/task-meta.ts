import type { TaskItem } from "@/types";

export const TASK_PRIORITIES: {
  id: TaskItem["priority"];
  label: string;
  dot: string;
}[] = [
  { id: "p1", label: "P1 · Urgent", dot: "bg-[#F2A79A]" },
  { id: "p2", label: "P2 · High", dot: "bg-[#E6BA62]" },
  { id: "p3", label: "P3 · Medium", dot: "bg-[#F3D87B]" },
  { id: "p4", label: "P4 · Low", dot: "bg-[#67C7E4]" },
];

export const TASK_STAGES: {
  id: TaskItem["status"];
  label: string;
}[] = [
  { id: "todo", label: "To Do" },
  { id: "in_progress", label: "Doing" },
  { id: "review", label: "Review" },
  { id: "completed", label: "Done" },
];

export const TASK_TAGS = [
  "Dev",
  "Work",
  "Study",
  "Personal",
  "Health",
  "Life",
] as const;

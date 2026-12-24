"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TaskItem } from "@/types";
import { toast, strobiToast } from "@/lib/utils/toasts";
import { useAuth } from "@/components/shared/AuthProvider";
import { generateKeyBetween } from "@/lib/utils/lexorank";
import { persistToIDB, getSyncFromCacheOrLocal } from "@/lib/offline/idb-storage";
import {
  isGuestMode,
  getActiveUserId as resolveActiveUserId,
} from "@/lib/queries/session-context";

const TASKS_STORAGE_KEY = "invictus_tasks_db";

const getActiveUserId = (user: any) =>
  resolveActiveUserId(user, "user_1kapw9sad_1784744868999");

// Helper to get local tasks with fast cache & IndexedDB sync
export function getLocalTasks(): TaskItem[] {
  if (typeof window === "undefined") return [];
  const items = getSyncFromCacheOrLocal<TaskItem[]>(TASKS_STORAGE_KEY, []);
  if (Array.isArray(items) && items.length > 0) {
    const sanitized = items.filter((t) => !t.id?.startsWith("task_seed_"));
    return sanitized;
  }
  return [];
}

// Helper to save local tasks with non-blocking IndexedDB persistence
export function saveLocalTasks(tasks: TaskItem[]) {
  if (typeof window === "undefined") return;
  persistToIDB(TASKS_STORAGE_KEY, tasks).catch(() => {});
}

// 1. Fetch All Tasks Hook (MongoDB Atlas Connected + Local Fallback)
export function useTasks() {
  const { user } = useAuth();
  const userId = getActiveUserId(user);

  return useQuery<TaskItem[]>({
    queryKey: ["tasks", userId],
    queryFn: async () => {
      if (isGuestMode(user)) {
        return getLocalTasks();
      }

      try {
        const res = await fetch(`/api/tasks?userId=${userId}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            // Strip any legacy mock seed tasks
            const sanitized = data.filter((t: any) => !t.id?.startsWith("task_seed_"));
            saveLocalTasks(sanitized);
            return sanitized;
          }
        }
      } catch (err) {
        console.warn("API /api/tasks fetch error, using local database:", err);
      }
      return getLocalTasks();
    },
    staleTime: 1000 * 60 * 2,
  });
}

// 2. Create Task Mutation (MongoDB Atlas Connected)
export function useCreateTask() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (newTask: Omit<TaskItem, "id" | "createdAt" | "updatedAt">) => {
      const userId = getActiveUserId(user);
      const task: TaskItem = {
        ...newTask,
        id: `task_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`,
        userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const existing = getLocalTasks();
      const updated = [task, ...existing];
      saveLocalTasks(updated);

      if (!isGuestMode(user)) {
        try {
          await fetch("/api/tasks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(task),
          });
        } catch (err) {
          console.warn("MongoDB /api/tasks sync warning:", err);
        }
      }

      return task;
    },
    onSuccess: (task) => {
      const userId = getActiveUserId(user);
      queryClient.setQueryData<TaskItem[]>(["tasks", userId], (old = []) => [task, ...old]);
      queryClient.setQueryData<TaskItem[]>(["tasks"], (old = []) => [task, ...old]);
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["tasks", userId] });
      strobiToast.tasks(`Created "${task.title}"! 🎯`, {
        description: `Added to #${task.projectTag || "General"}`,
      });
    },
  });
}

// 3. Update Task Mutation (MongoDB Atlas Connected)
export function useUpdateTask() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { id: string; updates: Partial<TaskItem> }) => {
      const userId = getActiveUserId(user);
      const existing = getLocalTasks();
      const idx = existing.findIndex((t) => t.id === payload.id);
      if (idx === -1) throw new Error("Task not found");

      const updatedTask: TaskItem = {
        ...existing[idx],
        ...payload.updates,
        userId,
        updatedAt: new Date().toISOString(),
      };

      if (payload.updates.status === "completed" && !updatedTask.completedAt) {
        updatedTask.completedAt = new Date().toISOString();
      }

      existing[idx] = updatedTask;
      saveLocalTasks(existing);

      if (!isGuestMode(user)) {
        try {
          await fetch("/api/tasks", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...updatedTask, userId }),
          });
        } catch (err) {
          console.warn("MongoDB /api/tasks update warning:", err);
        }
      }

      return updatedTask;
    },
    onMutate: async (payload) => {
      const userId = getActiveUserId(user);
      await queryClient.cancelQueries({ queryKey: ["tasks"] });
      const prevByUser = queryClient.getQueryData<TaskItem[]>(["tasks", userId]);
      const prevGlobal = queryClient.getQueryData<TaskItem[]>(["tasks"]);

      const applyPatch = (old: TaskItem[] | undefined) => {
        if (!Array.isArray(old)) return old;
        return old.map((t) =>
          t.id === payload.id
            ? {
                ...t,
                ...payload.updates,
                updatedAt: new Date().toISOString(),
                ...(payload.updates.status === "completed" && !t.completedAt
                  ? { completedAt: new Date().toISOString() }
                  : {}),
              }
            : t
        );
      };

      queryClient.setQueryData<TaskItem[]>(["tasks", userId], applyPatch);
      queryClient.setQueryData<TaskItem[]>(["tasks"], applyPatch);
      return { prevByUser, prevGlobal, userId };
    },
    onError: (_err, _payload, context) => {
      if (context?.prevByUser) {
        queryClient.setQueryData(["tasks", context.userId], context.prevByUser);
      }
      if (context?.prevGlobal) {
        queryClient.setQueryData(["tasks"], context.prevGlobal);
      }
    },
    onSuccess: (updatedTask) => {
      const userId = getActiveUserId(user);
      queryClient.setQueryData<TaskItem[]>(["tasks", userId], (old = []) =>
        old.map((t) => (t.id === updatedTask.id ? updatedTask : t))
      );
      queryClient.setQueryData<TaskItem[]>(["tasks"], (old = []) =>
        old.map((t) => (t.id === updatedTask.id ? updatedTask : t))
      );
      if (updatedTask.status === "completed") {
        strobiToast.tasks(`Conquered "${updatedTask.title}"! ⚡`, {
          description: "Marked as completed • Queue yields to your focus 🎯",
          quip: "Queue yields to your focus 🎯",
        });
      } else {
        toast.success(`Updated "${updatedTask.title}"! ✨`, {
          description: "Task parameters updated successfully.",
        });
      }
    },
  });
}

// 4. Delete Task Mutation (MongoDB Atlas Connected)
export function useDeleteTask() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (taskId: string) => {
      const userId = getActiveUserId(user);
      const existing = getLocalTasks();
      const taskToDelete = existing.find((t) => t.id === taskId);
      const filtered = existing.filter((t) => t.id !== taskId);
      saveLocalTasks(filtered);

      if (!isGuestMode(user)) {
        try {
          await fetch(`/api/tasks?id=${encodeURIComponent(taskId)}&userId=${encodeURIComponent(userId)}`, {
            method: "DELETE",
          });
        } catch (err) {
          console.warn("MongoDB /api/tasks delete warning:", err);
        }
      }

      return { taskId, task: taskToDelete };
    },
    onSuccess: ({ taskId, task }) => {
      const userId = getActiveUserId(user);
      queryClient.setQueryData<TaskItem[]>(["tasks", userId], (old = []) =>
        old.filter((t) => t.id !== taskId)
      );
      queryClient.setQueryData<TaskItem[]>(["tasks"], (old = []) =>
        old.filter((t) => t.id !== taskId)
      );
      toast(task ? `Deleted "${task.title}"` : "Task Deleted", {
        description: task ? `Removed from workflow.` : "Item removed from workflow.",
        action: task
          ? {
              label: "Undo",
              onClick: async () => {
                const current = getLocalTasks();
                const restored = [task, ...current];
                saveLocalTasks(restored);
                queryClient.setQueryData<TaskItem[]>(["tasks", userId], (old = []) => [task, ...old]);
                queryClient.setQueryData<TaskItem[]>(["tasks"], (old = []) => [task, ...old]);
                if (!isGuestMode(user)) {
                  try {
                    await fetch("/api/tasks", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(task),
                    });
                  } catch (e) {
                    console.warn("Undo sync warning:", e);
                  }
                }
                toast.success(`Restored "${task.title}"! 📋`, {
                  description: "Restored to active workflow queue.",
                });
              },
            }
          : undefined,
      });
    },
  });
}

// 5. Toggle Subtask Mutation
export function useToggleSubtask() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { taskId: string; subtaskId: string }) => {
      const userId = getActiveUserId(user);
      const existing = getLocalTasks();
      const taskIdx = existing.findIndex((t) => t.id === payload.taskId);
      if (taskIdx === -1) throw new Error("Task not found");

      const task = existing[taskIdx];
      const updatedSubtasks = task.subtasks.map((s) =>
        s.id === payload.subtaskId ? { ...s, completed: !s.completed } : s
      );

      // Check if all subtasks completed
      const allDone = updatedSubtasks.length > 0 && updatedSubtasks.every((s) => s.completed);
      const updatedTask: TaskItem = {
        ...task,
        subtasks: updatedSubtasks,
        status: allDone ? "completed" : task.status === "completed" ? "in_progress" : task.status,
        userId,
        updatedAt: new Date().toISOString(),
      };

      existing[taskIdx] = updatedTask;
      saveLocalTasks(existing);

      if (!isGuestMode(user)) {
        try {
          await fetch("/api/tasks", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...updatedTask, userId }),
          });
        } catch (err) {
          console.warn("MongoDB /api/tasks toggle subtask warning:", err);
        }
      }

      return updatedTask;
    },
    onSuccess: (updatedTask) => {
      const userId = getActiveUserId(user);
      queryClient.setQueryData<TaskItem[]>(["tasks", userId], (old = []) =>
        old.map((t) => (t.id === updatedTask.id ? updatedTask : t))
      );
      queryClient.setQueryData<TaskItem[]>(["tasks"], (old = []) =>
        old.map((t) => (t.id === updatedTask.id ? updatedTask : t))
      );
    },
  });
}

/**
 * 6. Lexicographical Fractional Reorder Mutation (Benchmark: Linear)
 * Reorders a task in O(1) time by computing a fractional midpoint orderKey.
 */
export function useReorderTask() {
  const updateTask = useUpdateTask();

  const reorder = async (
    taskId: string,
    prevKey?: string,
    nextKey?: string
  ) => {
    const newKey = generateKeyBetween(prevKey, nextKey);
    return updateTask.mutateAsync({
      id: taskId,
      updates: { orderKey: newKey },
    });
  };

  return { reorder };
}

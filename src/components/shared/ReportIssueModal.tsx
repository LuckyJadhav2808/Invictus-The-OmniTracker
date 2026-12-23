"use client";

import { useState } from "react";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { useAuth } from "@/components/shared/AuthProvider";
import { strobiToast } from "@/lib/utils/toasts";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReportIssueModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type IssueCategory = "bug" | "feature" | "ui" | "other";
type IssueSeverity = "low" | "medium" | "high";

const CATEGORIES: Array<{ value: IssueCategory; label: string }> = [
  { value: "bug", label: "Bug" },
  { value: "feature", label: "Feature" },
  { value: "ui", label: "UI / Polish" },
  { value: "other", label: "Other" },
];

const SEVERITIES: Array<{ value: IssueSeverity; label: string }> = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export function ReportIssueModal({ open, onOpenChange }: ReportIssueModalProps) {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<IssueCategory>("bug");
  const [severity, setSeverity] = useState<IssueSeverity>("medium");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      strobiToast.error("Please enter an issue title.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          severity,
          reportedBy: user?.displayName || user?.email || "Invictus User",
          userId: user?.uid || "user-default",
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit issue report");

      strobiToast.today(`Reported "${title.trim()}"`, {
        description: `Logged under ${category.toUpperCase()} · ${severity.toUpperCase()}`,
        expression: "celebrate",
      });
      setTitle("");
      setDescription("");
      setCategory("bug");
      setSeverity("medium");
      onOpenChange(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to submit issue report.";
      strobiToast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ResponsiveFormContainer
      open={open}
      onOpenChange={onOpenChange}
      title="Send Feedback"
      description="Report a bug or suggest a feature for Invictus."
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        <label className="block space-y-1.5">
          <span className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2] px-1">
            Summary
          </span>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. PDF statement formatting on mobile"
            className="w-full h-11 px-4 rounded-[16px] bg-[#FAF7F2] dark:bg-[#262422] text-[14px] text-[#1B1917] dark:text-[#F4EFE6] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917] dark:focus:ring-[var(--pastel-mint)]"
          />
        </label>

        <div className="space-y-1.5">
          <span className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2] px-1 block">
            Category
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={cn(
                  "h-9 rounded-full text-[12px] font-semibold transition-colors cursor-pointer",
                  category === c.value
                    ? "bg-[#1B1917] text-[#FAF7F2] dark:bg-[#F4EFE6] dark:text-[#141210]"
                    : "bg-[#FAF7F2] dark:bg-[#262422] text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6]"
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2] px-1 block">
            Priority
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {SEVERITIES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setSeverity(s.value)}
                className={cn(
                  "h-9 rounded-full text-[12px] font-semibold transition-colors cursor-pointer",
                  severity === s.value
                    ? s.value === "high"
                      ? "bg-[var(--pastel-coral)] text-[#141210]"
                      : s.value === "medium"
                      ? "bg-[var(--pastel-gold)] text-[#141210]"
                      : "bg-[var(--pastel-mint)] text-[#141210]"
                    : "bg-[#FAF7F2] dark:bg-[#262422] text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6]"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[12px] font-medium text-[#57524C] dark:text-[#B3ACA2] px-1">
            Details (optional)
          </span>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explain what happened or what you'd love to see..."
            className="w-full p-4 rounded-[16px] bg-[#FAF7F2] dark:bg-[#262422] text-[14px] text-[#1B1917] dark:text-[#F4EFE6] placeholder:text-[#A39D94] focus:outline-none focus:ring-2 focus:ring-[#1B1917] dark:focus:ring-[var(--pastel-mint)] resize-none min-h-[88px]"
          />
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-12 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[14px] active:scale-[0.98] cursor-pointer transition-transform flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Send className="size-4" />
          <span>{isSubmitting ? "Submitting..." : "Submit Report"}</span>
        </button>
      </form>
    </ResponsiveFormContainer>
  );
}

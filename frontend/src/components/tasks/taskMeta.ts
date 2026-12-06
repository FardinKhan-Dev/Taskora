import { AlertCircle, CheckCircle2, Clock, Eye, XCircle } from "lucide-react";
import type { ElementType } from "react";
import type { TaskPriority } from "@/types";

export type BadgeColor =
  | "primary"
  | "success"
  | "error"
  | "warning"
  | "info"
  | "light"
  | "dark";

export type CanonicalTaskStatus =
  | "To Do"
  | "In Progress"
  | "Review"
  | "Done"
  | "Blocked";

export const KANBAN_COLUMNS: CanonicalTaskStatus[] = [
  "To Do",
  "In Progress",
  "Review",
  "Done",
  "Blocked",
];

export const TASK_STATUS_META: Record<
  CanonicalTaskStatus,
  {
    label: string;
    color: BadgeColor;
    progress: number;
    icon: ElementType;
    iconClass: string;
    dotClass: string;
  }
> = {
  "To Do": {
    label: "To Do",
    color: "light",
    progress: 0,
    icon: Clock,
    iconClass: "text-gray-500 dark:text-gray-400",
    dotClass: "bg-gray-400",
  },
  "In Progress": {
    label: "In Progress",
    color: "warning",
    progress: 50,
    icon: AlertCircle,
    iconClass: "text-warning-500",
    dotClass: "bg-warning-500",
  },
  Review: {
    label: "Review",
    color: "info",
    progress: 75,
    icon: Eye,
    iconClass: "text-blue-light-500",
    dotClass: "bg-blue-light-500",
  },
  Done: {
    label: "Done",
    color: "success",
    progress: 100,
    icon: CheckCircle2,
    iconClass: "text-success-500",
    dotClass: "bg-success-500",
  },
  Blocked: {
    label: "Blocked",
    color: "error",
    progress: 25,
    icon: XCircle,
    iconClass: "text-error-500",
    dotClass: "bg-error-500",
  },
};

export const PRIORITY_BADGE_MAP: Record<
  TaskPriority,
  { label: string; color: BadgeColor }
> = {
  low: { label: "Low", color: "light" },
  Low: { label: "Low", color: "light" },
  medium: { label: "Medium", color: "info" },
  Medium: { label: "Medium", color: "info" },
  high: { label: "High", color: "warning" },
  High: { label: "High", color: "warning" },
  urgent: { label: "Urgent", color: "error" },
  Urgent: { label: "Urgent", color: "error" },
};

export const normalizeTaskStatus = (status?: string): CanonicalTaskStatus => {
  switch (status) {
    case "To Do":
    case "todo":
      return "To Do";
    case "In Progress":
    case "in_progress":
      return "In Progress";
    case "Review":
      return "Review";
    case "Done":
    case "completed":
      return "Done";
    case "Blocked":
    case "cancelled":
      return "Blocked";
    default:
      return "To Do";
  }
};

export const formatDueDate = (
  iso?: string,
  status?: CanonicalTaskStatus,
): { text: string; isOverdue: boolean } => {
  if (!iso) return { text: "No due date", isOverdue: false };
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return { text: "No due date", isOverdue: false };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(parsed);
  due.setHours(0, 0, 0, 0);

  return {
    text: parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    isOverdue: due < today && status !== "Done",
  };
};


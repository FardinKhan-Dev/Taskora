import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Calendar, Edit3, Info, Loader2, Trash2 } from "lucide-react";
import Badge from "@/components/ui/badge/Badge";
import { Modal } from "@/components/ui/reusableComponents";
import {
  useDeleteTaskMutation,
  useGetTasksQuery,
  useUpdateTaskMutation,
} from "@/features/tasks/tasksApi";
import type { Task } from "@/types";
import {
  KANBAN_COLUMNS,
  PRIORITY_BADGE_MAP,
  TASK_STATUS_META,
  formatDueDate,
  normalizeTaskStatus,
  type BadgeColor,
  type CanonicalTaskStatus,
} from "./taskMeta";

const LazyEditTaskForm = lazy(() => import("./EditTaskForm"));

interface ExtendedTask extends Task {
  category?: string;
}

export interface TaskListProps {
  onTaskClick: (taskId: string) => void;
  statusFilter?: string;
  priorityFilter?: string;
  searchQuery?: string;
  onTaskCountsUpdate?: (counts: Record<string, number>) => void;
  emptyState?: React.ReactNode;
}

const TaskList: React.FC<TaskListProps> = ({
  onTaskClick,
  statusFilter,
  priorityFilter = "all",
  searchQuery = "",
  onTaskCountsUpdate,
  emptyState,
}) => {
  const [selectedTask, setSelectedTask] = useState<ExtendedTask | null>(null);
  const [editingTask, setEditingTask] = useState<ExtendedTask | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useGetTasksQuery();
  const [deleteTask, { isLoading: isDeleting }] = useDeleteTaskMutation();
  const [updateTask] = useUpdateTaskMutation();

  const tasks: ExtendedTask[] = useMemo(
    () => ((data?.data?.tasks as ExtendedTask[]) ?? []),
    [data?.data?.tasks],
  );

  useEffect(() => {
    if (!onTaskCountsUpdate) return;
    const counts: Record<string, number> = { all: tasks.length };
    tasks.forEach((task) => {
      const normalized = normalizeTaskStatus(task.status);
      counts[normalized] = (counts[normalized] || 0) + 1;
    });
    onTaskCountsUpdate(counts);
  }, [tasks, onTaskCountsUpdate]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      const statusMatch =
        !statusFilter ||
        statusFilter === "all" ||
        normalizeTaskStatus(task.status) === normalizeTaskStatus(statusFilter);

      const priorityMatch =
        !priorityFilter ||
        priorityFilter === "all" ||
        task.priority?.toLowerCase() === priorityFilter.toLowerCase();

      const textMatch =
        !q ||
        task.title.toLowerCase().includes(q) ||
        (task.description ?? "").toLowerCase().includes(q) ||
        (task.category ?? "").toLowerCase().includes(q) ||
        (task.tags ?? []).some((tag) => tag.toLowerCase().includes(q));

      return statusMatch && priorityMatch && textMatch;
    });
  }, [tasks, statusFilter, priorityFilter, searchQuery]);

  const handleStatusChange = async (
    task: ExtendedTask,
    nextStatus: CanonicalTaskStatus,
  ) => {
    if (normalizeTaskStatus(task.status) === nextStatus) return;
    setUpdatingId(task._id);
    try {
      await updateTask({ id: task._id, status: nextStatus }).unwrap();
      toast.success(`Updated status to ${nextStatus}`);
    } catch {
      toast.error("Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTask(id).unwrap();
      toast.success("Task deleted");
      setSelectedTask(null);
    } catch {
      toast.error("Failed to delete");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-gray-800 dark:bg-white/3">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-16 animate-pulse rounded-xl bg-gray-100 dark:bg-white/5"
          />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-error-500/30 bg-error-50 p-6 text-center text-error-600 dark:bg-error-500/10 dark:text-error-500">
        <Info className="mx-auto mb-2 size-5" />
        {(error as { data?: { message?: string } })?.data?.message ||
          "Failed to load tasks"}
      </div>
    );
  }

  if (!filteredTasks.length) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        {emptyState}
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {filteredTasks.map((task) => {
            const canonicalStatus = normalizeTaskStatus(task.status);
            const statusMeta = TASK_STATUS_META[canonicalStatus];
            const StatusIcon = statusMeta.icon;
            const priorityMeta = PRIORITY_BADGE_MAP[task.priority] ?? {
              label: task.priority || "Medium",
              color: "light" as BadgeColor,
            };
            const due = formatDueDate(task.dueDate, canonicalStatus);
            const progress = statusMeta.progress;

            return (
              <div
                key={task._id}
                onClick={() => onTaskClick(task._id)}
                className="group flex cursor-pointer flex-col gap-3 p-4 transition-colors hover:bg-gray-50 sm:p-5 md:flex-row md:items-center md:justify-between md:gap-4 dark:hover:bg-white/[0.02]"
              >
                {/* LEFT: ICON + TITLE + DESC */}
                <div className="flex min-w-0 flex-1 items-start gap-3.5 md:items-center">
                  <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 md:mt-0 dark:bg-gray-800">
                    <StatusIcon className={`size-5 ${statusMeta.iconClass}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="truncate text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                        {task.title}
                      </h4>
                      {task.category && (
                        <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-white/5 dark:text-gray-400">
                          {task.category}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-theme-xs text-gray-500 dark:text-gray-400">
                      {task.description || "No description"}
                    </p>
                  </div>
                </div>

                {/* RIGHT / META BAR */}
                <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end md:gap-4">
                  {/* PROGRESS (DESKTOP) */}
                  <div className="hidden w-28 flex-col items-end lg:flex">
                    <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                      {progress}% done
                    </span>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                      <div
                        className="h-full rounded-full bg-brand-500 transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {/* PRIORITY + DUE DATE */}
                  <div className="flex items-center gap-2.5">
                    <Badge size="sm" color={priorityMeta.color}>
                      {priorityMeta.label}
                    </Badge>
                    <span
                      className={`inline-flex items-center gap-1 text-theme-xs whitespace-nowrap ${
                        due.isOverdue
                          ? "font-medium text-error-600 dark:text-error-500"
                          : "text-gray-500 dark:text-gray-400"
                      }`}
                    >
                      <Calendar className="size-3.5" />
                      {due.text}
                    </span>
                  </div>

                  {/* STATUS SELECTOR + ACTIONS */}
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Change status for ${task.title}`}
                      disabled={updatingId === task._id}
                      value={canonicalStatus}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        void handleStatusChange(
                          task,
                          e.target.value as CanonicalTaskStatus,
                        )
                      }
                      className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-theme-xs font-medium text-gray-700 outline-none focus:border-brand-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                    >
                      {KANBAN_COLUMNS.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                      <button
                        type="button"
                        title="Edit task"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingTask(task);
                        }}
                        className="rounded-lg p-1.5 text-gray-500 hover:bg-brand-50 hover:text-brand-600 dark:text-gray-400 dark:hover:bg-brand-500/15 dark:hover:text-brand-400"
                      >
                        <Edit3 className="size-4" />
                      </button>
                      <button
                        type="button"
                        title="Delete task"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTask(task);
                        }}
                        className="rounded-lg p-1.5 text-gray-500 hover:bg-error-50 hover:text-error-600 dark:text-gray-400 dark:hover:bg-error-500/15 dark:hover:text-error-500"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* DELETE CONFIRM MODAL */}
      <Modal
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title="Delete Task"
        size="sm"
      >
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Delete Task
          </h3>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Are you sure you want to delete{" "}
            <strong className="text-gray-900 dark:text-white">
              {selectedTask?.title}
            </strong>
            ? This action cannot be undone.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setSelectedTask(null)}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() =>
                selectedTask && void handleDelete(selectedTask._id)
              }
              className="inline-flex items-center gap-2 rounded-lg bg-error-600 px-4 py-2 text-sm font-medium text-white hover:bg-error-500 disabled:opacity-60"
            >
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              Delete
            </button>
          </div>
        </div>
      </Modal>

      {/* EDIT MODAL */}
      <Modal
        isOpen={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        title="Edit Task"
        size="lg"
      >
        <Suspense
          fallback={
            <div className="p-8 text-center">
              <Loader2 className="mx-auto size-6 animate-spin text-brand-500" />
            </div>
          }
        >
          {editingTask && (
            <LazyEditTaskForm
              task={editingTask}
              onClose={() => setEditingTask(null)}
            />
          )}
        </Suspense>
      </Modal>
    </>
  );
};

export default TaskList;

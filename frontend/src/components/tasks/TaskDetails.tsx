import React, { useState, useEffect, useCallback, lazy, Suspense } from "react";
import {
  Loader2,
  Info,
  Pencil,
  CheckSquare,
  Sparkles,
  Tag,
  AlertCircle,
  User as UserIcon,
  ChevronDown,
  ChevronUp,
  Calendar,
  Clock,
  AlignLeft,
  FolderKanban,
  Check,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion";
import { useAppDispatch } from "@/hooks/useAppStore";
import {
  useGetTaskQuery,
  useUpdateSubtaskMutation,
  useGenerateSubtasksMutation,
  tasksApi,
} from "../../features/tasks/tasksApi";
import { Modal } from "../ui/reusableComponents/index";
import useSocketEvents from "../../hooks/useSocketEvents";
import Badge from "@/components/ui/badge/Badge";
import {
  normalizeTaskStatus,
  TASK_STATUS_META,
  PRIORITY_BADGE_MAP,
} from "./taskMeta";

export interface TaskDetailsProps {
  taskId: string;
  isProjectTask?: boolean;
  projectId?: string | null;
  onClose?: () => void;
}

const LazyEditTaskForm = lazy(() => import("./EditTaskForm"));

const TaskDetails: React.FC<TaskDetailsProps> = ({
  taskId,
  isProjectTask = false,
  projectId = null,
  onClose,
}) => {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSubtasksOpen, setIsSubtasksOpen] = useState(true);

  const { data, isLoading, isError, error } = useGetTaskQuery(taskId);
  const task = (data as any)?.data?.task;

  const [updateSubtask, { isLoading: isUpdatingSubtask }] =
    useUpdateSubtaskMutation();
  const [generateSubtasks, { isLoading: isGenerating }] =
    useGenerateSubtasksMutation();

  const handleGenerateSubtasks = async () => {
    try {
      await generateSubtasks(taskId).unwrap();
      toast.success("Subtasks generated successfully!");
      setIsSubtasksOpen(true);
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate subtasks.");
    }
  };

  const { on } = useSocketEvents();
  const dispatch = useAppDispatch();

  const handleAnalysisComplete = useCallback(
    (eventData: any) => {
      if (eventData.taskId === taskId) {
        dispatch(
          tasksApi.util.updateQueryData(
            "getTask" as any,
            taskId as any,
            (draft: any) => {
              if (draft?.data?.task) {
                const analysis = eventData.analysis;
                draft.data.task.priority = analysis.priority;
                draft.data.task.category = analysis.category;
                draft.data.task.tags = analysis.tags;
                draft.data.task.description = analysis.description;
              }
            },
          ),
        );
      }
    },
    [taskId, dispatch],
  );

  useEffect(() => {
    if (!taskId) return;
    const cleanup = [on("task:analysis_complete", handleAnalysisComplete)];
    return () => cleanup.forEach((c) => c());
  }, [taskId, on, handleAnalysisComplete]);

  const handleSubtaskToggle = async (
    subtaskId: string,
    currentCompletedStatus: boolean,
  ) => {
    if (isUpdatingSubtask) return;
    try {
      await updateSubtask({
        taskId,
        subtaskId,
        completed: !currentCompletedStatus,
      }).unwrap();
      toast.success(
        !currentCompletedStatus ? "Subtask completed!" : "Subtask reopened.",
      );
    } catch {
      toast.error("Failed to update subtask.");
    }
  };

  const subtasks = task?.subtasks || [];
  const completedSubtasksCount = subtasks.filter(
    (s: any) => s.isCompleted || s.completed,
  ).length;
  const totalSubtasksCount = subtasks.length;
  const subtasksProgress =
    totalSubtasksCount > 0
      ? Math.round((completedSubtasksCount / totalSubtasksCount) * 100)
      : 0;

  const getDueProgress = () => {
    if (!task?.createdAt || !task?.dueDate) return 0;
    const created = new Date(task.createdAt).getTime();
    const due = new Date(task.dueDate).getTime();
    const now = Date.now();
    const total = due - created;
    const elapsed = now - created;
    if (total <= 0) return 100;
    return Math.min(Math.max(Math.round((elapsed / total) * 100), 0), 100);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "Not set";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white p-12 text-gray-500 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
        <Loader2 className="mb-3 size-8 animate-spin text-brand-500" />
        <span className="text-theme-sm font-medium">Loading task details...</span>
      </div>
    );
  }

  if (isError || !task) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center gap-3 rounded-xl border border-error-200 bg-error-50 p-4 text-theme-sm text-error-700 dark:border-error-800 dark:bg-error-500/10 dark:text-error-400">
          <Info className="size-5 shrink-0" />
          <span>{(error as any)?.data?.message || "Task not found."}</span>
        </div>
      </div>
    );
  }

  const canonicalStatus = normalizeTaskStatus(task.status);
  const statusMeta = TASK_STATUS_META[canonicalStatus];
  const priorityMeta =
    PRIORITY_BADGE_MAP[task.priority as keyof typeof PRIORITY_BADGE_MAP] ||
    PRIORITY_BADGE_MAP.Medium;
  const isOverdue =
    task.dueDate &&
    new Date(task.dueDate) < new Date() &&
    canonicalStatus !== "Done";
  const dueProgress = getDueProgress();
  const projectName = task.project?.name || task.project?.title;
  const showAssigneeCard = Boolean(
    isProjectTask || task.project || task.assignedTo,
  );

  return (
    <>
      <div className="w-full space-y-1 rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-lg sm:p-6 dark:border-gray-800 dark:bg-gray-900">
        {/* HEADER: Title & Quick Actions */}
        <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-start sm:justify-between dark:border-gray-800">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl dark:text-white">
              {task.title}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2 self-start">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-theme-xs font-semibold text-gray-700 shadow-theme-xs transition hover:bg-gray-50 hover:text-gray-900 dark:border-gray-800 dark:bg-white/5 dark:text-gray-200 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Pencil className="size-3.5" />
              <span>Edit Task</span>
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close task details"
                className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-white/5 dark:hover:text-gray-200"
              >
                <X className="size-5" />
              </button>
            )}
          </div>
        </div>

        {/* BADGES & TAGS ROW */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Badge */}
          <Badge color={statusMeta.color} size="sm">
            <statusMeta.icon className="size-3.5" />
            <span>{statusMeta.label}</span>
          </Badge>

          {/* Priority Badge */}
          <Badge color={priorityMeta.color} size="sm">
            <AlertCircle className="size-3.5" />
            <span>{priorityMeta.label} Priority</span>
          </Badge>

          {/* Category Badge */}
          {task.category && (
            <Badge color="light" size="sm">
              <span>{task.category}</span>
            </Badge>
          )}

          {/* Project Badge */}
          {projectName && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-theme-xs font-medium text-gray-700 dark:border-gray-800 dark:bg-white/5 dark:text-gray-300">
              <FolderKanban className="size-3 text-brand-500" />
              <span>{projectName}</span>
            </span>
          )}

          {/* Tags */}
          {task.tags && task.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {task.tags.map((tag: string, index: number) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
                >
                  <Tag className="size-3" />
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* INFO CARDS GRID: Assignee (Project Tasks Only) & Timeline */}
        <div
          className={`grid grid-cols-1 gap-4 ${
            showAssigneeCard ? "sm:grid-cols-2" : ""
          }`}
        >
          {/* ASSIGNEE CARD */}
          {showAssigneeCard && (
            <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-white/[0.02]">
              <span className="mb-2.5 flex items-center gap-1.5 text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                <UserIcon className="size-3.5" />
                <span>Assigned To</span>
              </span>

              {task.assignedTo ? (
                <div className="flex items-center gap-3">
                  {task.assignedTo.avatar ? (
                    <img
                      src={task.assignedTo.avatar}
                      alt={task.assignedTo.name}
                      className="size-10 rounded-full border border-gray-200 object-cover dark:border-gray-700"
                    />
                  ) : (
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white shadow-theme-xs">
                      {getInitials(task.assignedTo.name)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                      {task.assignedTo.name}
                    </p>
                    {task.assignedTo.email && (
                      <p className="truncate text-theme-xs text-gray-500 dark:text-gray-400">
                        {task.assignedTo.email}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-theme-sm italic text-gray-400">Unassigned</p>
              )}
            </div>
          )}

          {/* TIMELINE / DATES CARD */}
          <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-white/[0.02]">
            <span className="flex items-center gap-1.5 text-theme-xs font-medium text-gray-500 dark:text-gray-400 mb-2.5">
              <Calendar className="size-3.5" />
              <span>Timeline</span>
            </span>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-theme-xs">
                <span className="text-gray-500 dark:text-gray-400">Created:</span>
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  {formatDate(task.createdAt)}
                </span>
              </div>

              <div className="flex items-center justify-between text-theme-xs">
                <span className="text-gray-500 dark:text-gray-400">Due Date:</span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    isOverdue
                      ? "text-error-600 dark:text-error-400"
                      : "text-gray-800 dark:text-white/90"
                  }`}
                >
                  <Clock className="size-3" />
                  {formatDate(task.dueDate)}
                  {isOverdue && (
                    <span className="rounded bg-error-50 px-1.5 py-0.2 text-[10px] text-error-600 dark:bg-error-500/15 dark:text-error-400">
                      Overdue
                    </span>
                  )}
                </span>
              </div>

              {/* Due Progress Bar */}
              {task.dueDate && (
                <div className="pt-1.5">
                  <div className="flex items-center justify-between text-[11px] text-gray-400 mb-1">
                    <span>Progress</span>
                    <span>{dueProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        isOverdue
                          ? "bg-error-500"
                          : dueProgress > 75
                            ? "bg-warning-500"
                            : "bg-success-500"
                      }`}
                      style={{ width: `${dueProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* DESCRIPTION SECTION */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-white/[0.02]">
          <h3 className="flex items-center gap-2 text-theme-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400 mb-3">
            <AlignLeft className="size-3.5 text-brand-500" />
            <span>Description</span>
          </h3>
          <p className="text-theme-sm text-gray-700 leading-relaxed whitespace-pre-wrap dark:text-gray-300">
            {task.description || (
              <span className="italic text-gray-400">No description provided.</span>
            )}
          </p>
        </div>

        {/* AI SUBTASKS SECTION */}
        <div className="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.02] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2.5">
              <CheckSquare className="size-4 text-brand-500" />
              <h3 className="text-theme-sm font-bold text-gray-900 dark:text-white">
                Sub-tasks
              </h3>
              {totalSubtasksCount > 0 && (
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-theme-xs font-semibold text-gray-600 dark:bg-white/5 dark:text-gray-300">
                  {completedSubtasksCount} / {totalSubtasksCount}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Generate AI Button */}
              <button
                type="button"
                onClick={handleGenerateSubtasks}
                disabled={isGenerating}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-theme-xs font-semibold text-white shadow-theme-xs transition hover:bg-brand-600 disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="size-3.5" />
                    <span>Generate with AI</span>
                  </>
                )}
              </button>

              {/* Collapse/Expand Toggle */}
              <button
                type="button"
                onClick={() => setIsSubtasksOpen((prev) => !prev)}
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5"
                aria-label="Toggle subtasks"
              >
                {isSubtasksOpen ? (
                  <ChevronUp className="size-4" />
                ) : (
                  <ChevronDown className="size-4" />
                )}
              </button>
            </div>
          </div>

          {/* Subtasks Progress Bar */}
          {totalSubtasksCount > 0 && isSubtasksOpen && (
            <div className="px-5 pt-3">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  className="h-full bg-brand-500 transition-all duration-300 rounded-full"
                  style={{ width: `${subtasksProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Subtasks List */}
          <AnimatePresence>
            {isSubtasksOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="p-4 sm:p-5">
                  {isGenerating ? (
                    <div className="flex flex-col items-center justify-center p-8 rounded-xl border border-brand-200 bg-brand-50/50 text-center dark:border-brand-500/20 dark:bg-brand-500/5">
                      <Sparkles className="size-6 text-brand-500 animate-pulse mb-2" />
                      <p className="text-theme-sm font-semibold text-brand-700 dark:text-brand-300">
                        AI is breaking down your task...
                      </p>
                      <p className="text-theme-xs text-gray-500 dark:text-gray-400 mt-1">
                        Generating structured sub-tasks based on the title and description.
                      </p>
                    </div>
                  ) : subtasks.length > 0 ? (
                    <ul className="space-y-2">
                      {subtasks.map((subtask: any) => {
                        const isDone = Boolean(
                          subtask.isCompleted || subtask.completed,
                        );
                        const id = subtask._id || subtask.id;

                        return (
                          <li
                            key={id}
                            onClick={() => handleSubtaskToggle(id, isDone)}
                            className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-100 bg-gray-50/50 p-3 transition hover:border-gray-200 hover:bg-gray-100/70 dark:border-gray-800 dark:bg-white/[0.02] dark:hover:border-gray-700 dark:hover:bg-white/5"
                          >
                            <div className="mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded border border-gray-300 bg-white transition dark:border-gray-700 dark:bg-gray-800">
                              {isDone && (
                                <Check className="size-3 text-brand-500 stroke-[3]" />
                              )}
                            </div>
                            <span
                              className={`text-theme-sm transition ${
                                isDone
                                  ? "line-through text-gray-400 dark:text-gray-500"
                                  : "text-gray-800 dark:text-gray-200"
                              }`}
                            >
                              {subtask.title || subtask.description}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center dark:border-gray-800">
                      <CheckSquare className="mx-auto size-8 text-gray-300 dark:text-gray-600 mb-2" />
                      <p className="text-theme-sm font-medium text-gray-700 dark:text-gray-300">
                        No sub-tasks created yet
                      </p>
                      <p className="text-theme-xs text-gray-500 dark:text-gray-400 mt-1 mb-4">
                        Click below to automatically generate sub-tasks using AI.
                      </p>
                      <button
                        type="button"
                        onClick={handleGenerateSubtasks}
                        disabled={isGenerating}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-theme-xs font-semibold text-white shadow-theme-xs transition hover:bg-brand-600"
                      >
                        <Sparkles className="size-3.5" />
                        <span>Generate with AI</span>
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* EDIT TASK MODAL */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Edit: ${task.title}`}
        size="lg"
      >
        <Suspense
          fallback={
            <div className="p-8 text-center text-gray-500">
              <Loader2 className="size-6 animate-spin mx-auto text-brand-500" />
            </div>
          }
        >
          {projectId && isProjectTask ? (
            <LazyEditTaskForm
              task={task}
              isProjectTask={true}
              projectId={projectId}
              onClose={() => setIsEditModalOpen(false)}
            />
          ) : (
            <LazyEditTaskForm
              task={task}
              onClose={() => setIsEditModalOpen(false)}
            />
          )}
        </Suspense>
      </Modal>
    </>
  );
};

export default TaskDetails;
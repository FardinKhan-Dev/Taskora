import React, { Suspense, lazy, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Calendar,
  CheckSquare,
  Edit3,
  Kanban,
  List,
  Loader2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PageMeta from "@/components/common/PageMeta";
import Badge from "@/components/ui/badge/Badge";
import { Modal } from "@/components/ui/reusableComponents";
import {
  KANBAN_COLUMNS,
  PRIORITY_BADGE_MAP,
  TASK_STATUS_META,
  formatDueDate,
  normalizeTaskStatus,
  type BadgeColor,
  type CanonicalTaskStatus,
} from "@/components/tasks/taskMeta";
import { useGetProjectsQuery } from "@/features/projects/projectsApi";
import {
  useDeleteTaskMutation,
  useGetTasksQuery,
  useUpdateTaskMutation,
} from "@/features/tasks/tasksApi";
import type { Task } from "@/types";

const LazyCreateTaskForm = lazy(
  () => import("@/components/tasks/CreateTaskForm"),
);
const LazyEditTaskForm = lazy(
  () => import("@/components/tasks/EditTaskForm"),
);
const LazyTaskDetails = lazy(() => import("@/components/tasks/TaskDetails"));

interface KanbanTask extends Task {
  category?: string;
  subtasks?: Array<{
    _id?: string;
    title: string;
    completed?: boolean;
    isCompleted?: boolean;
  }>;
}

const getProjectInfo = (
  project: KanbanTask["project"] | string | undefined,
): { id: string; name: string } | null => {
  if (!project) return null;
  if (typeof project === "string") return { id: project, name: "" };
  return { id: project._id, name: project.name };
};

const KanbanPage: React.FC = () => {
  const navigate = useNavigate();
  const { data: tasksData, isLoading, isError, error } = useGetTasksQuery();
  const { data: projectsData } = useGetProjectsQuery();
  const [updateTask] = useUpdateTaskMutation();
  const [deleteTask, { isLoading: isDeleting }] = useDeleteTaskMutation();

  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [mobileColumn, setMobileColumn] = useState<CanonicalTaskStatus | "all">(
    "all",
  );

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] =
    useState<CanonicalTaskStatus | null>(null);
  const [movingTaskId, setMovingTaskId] = useState<string | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<KanbanTask | null>(null);
  const [deletingTask, setDeletingTask] = useState<KanbanTask | null>(null);

  const tasks: KanbanTask[] = (tasksData?.data?.tasks as KanbanTask[]) ?? [];
  const projects = projectsData?.data?.projects ?? [];

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      const priorityMatch =
        priorityFilter === "all" ||
        task.priority?.toLowerCase() === priorityFilter.toLowerCase();

      const proj = getProjectInfo(
        task.project as KanbanTask["project"] | string | undefined,
      );
      const projectMatch =
        projectFilter === "all" || proj?.id === projectFilter;

      const textMatch =
        !q ||
        task.title.toLowerCase().includes(q) ||
        (task.description ?? "").toLowerCase().includes(q) ||
        (task.category ?? "").toLowerCase().includes(q) ||
        (task.tags ?? []).some((tag) => tag.toLowerCase().includes(q));

      return priorityMatch && projectMatch && textMatch;
    });
  }, [tasks, searchQuery, priorityFilter, projectFilter]);

  const groupedTasks = useMemo(() => {
    const groups: Record<CanonicalTaskStatus, KanbanTask[]> = {
      "To Do": [],
      "In Progress": [],
      Review: [],
      Done: [],
      Blocked: [],
    };
    filteredTasks.forEach((task) => {
      const status = normalizeTaskStatus(task.status);
      groups[status].push(task);
    });
    return groups;
  }, [filteredTasks]);

  const handleMoveStatus = async (
    task: KanbanTask,
    targetStatus: CanonicalTaskStatus,
  ) => {
    const currentStatus = normalizeTaskStatus(task.status);
    if (currentStatus === targetStatus) return;

    setMovingTaskId(task._id);
    try {
      await updateTask({ id: task._id, status: targetStatus }).unwrap();
      toast.success(`Moved "${task.title}" to ${targetStatus}`);
    } catch {
      toast.error("Failed to update task status");
    } finally {
      setMovingTaskId(null);
    }
  };

  const handleDropOnColumn = async (targetStatus: CanonicalTaskStatus) => {
    setDragOverColumn(null);
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t._id === draggedTaskId);
    setDraggedTaskId(null);
    if (task) {
      await handleMoveStatus(task, targetStatus);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    try {
      await deleteTask(deletingTask._id).unwrap();
      toast.success("Task deleted");
      setDeletingTask(null);
    } catch {
      toast.error("Failed to delete task");
    }
  };

  const visibleColumns =
    mobileColumn === "all" ? KANBAN_COLUMNS : [mobileColumn];

  const modalFallback = (
    <div className="flex items-center justify-center p-10 text-gray-500 dark:text-gray-400">
      <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
    </div>
  );

  return (
    <>
      <PageMeta
        title="Kanban Board | Taskora"
        description="Manage tasks across Kanban columns"
      />
      <PageBreadcrumb pageTitle="Kanban Board" />

      {/* TOP TOOLBAR */}
      <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-white/3">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
                Task Board
              </h2>
              <Badge size="sm" color="primary">
                {filteredTasks.length} tasks
              </Badge>
            </div>
            <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
              Drag cards across columns on desktop, or use quick status move on
              mobile and tablet
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* List / Kanban View Switcher */}
            <div className="inline-flex rounded-xl border border-gray-200 bg-gray-100 p-1 dark:border-gray-800 dark:bg-gray-900">
              <button
                type="button"
                onClick={() => navigate("/tasks")}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-theme-xs font-medium text-gray-600 transition hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              >
                <List className="size-4" />
                List
              </button>
              <button
                type="button"
                aria-current="page"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-theme-xs font-medium text-gray-900 shadow-theme-xs dark:bg-gray-800 dark:text-white"
              >
                <Kanban className="size-4 text-brand-500" />
                Kanban
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 sm:w-auto"
            >
              <Plus className="size-4" />
              Create Task
            </button>
          </div>
        </div>

        {/* FILTER CONTROLS */}
        <div className="mt-4 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center dark:border-gray-800">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks, tags, category..."
              className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pr-3 pl-9 text-theme-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-brand-400 focus:bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="h-10 rounded-lg border border-gray-200 bg-gray-50 px-3 text-theme-sm text-gray-700 outline-none focus:border-brand-400 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="h-10 rounded-lg border border-gray-200 bg-gray-50 px-3 text-theme-sm text-gray-700 outline-none focus:border-brand-400 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            >
              <option value="all">All Priorities</option>
              <option value="Urgent">Urgent</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        {/* MOBILE & TABLET QUICK COLUMN SWITCHER */}
        <div className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-1 xl:hidden">
          <button
            type="button"
            onClick={() => setMobileColumn("all")}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-theme-xs font-medium transition ${
              mobileColumn === "all"
                ? "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
                : "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400"
            }`}
          >
            All Columns ({filteredTasks.length})
          </button>
          {KANBAN_COLUMNS.map((col) => {
            const meta = TASK_STATUS_META[col];
            const active = mobileColumn === col;
            return (
              <button
                key={col}
                type="button"
                onClick={() => setMobileColumn(col)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-theme-xs font-medium transition ${
                  active
                    ? "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
                    : "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400"
                }`}
              >
                <span className={`size-2 rounded-full ${meta.dotClass}`} />
                <span>{meta.label}</span>
                <span>({groupedTasks[col].length})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* BOARD CONTENT */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {KANBAN_COLUMNS.map((col) => (
            <div
              key={col}
              className="h-96 min-w-0 animate-pulse rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-error-500/30 bg-error-50 p-6 text-center text-error-600 dark:bg-error-500/10 dark:text-error-500">
          <AlertCircle className="mx-auto mb-2 size-6" />
          {(error as { data?: { message?: string } })?.data?.message ||
            "Failed to load Kanban board tasks."}
        </div>
      ) : (
        <div
          className={
            mobileColumn === "all"
              ? "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
              : "grid grid-cols-1 gap-4"
          }
        >
          {visibleColumns.map((columnStatus) => {
            const meta = TASK_STATUS_META[columnStatus];
            const columnTasks = groupedTasks[columnStatus];
            const isOver = dragOverColumn === columnStatus;

            return (
              <div
                key={columnStatus}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverColumn !== columnStatus) {
                    setDragOverColumn(columnStatus);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverColumn === columnStatus) {
                    setDragOverColumn(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleDropOnColumn(columnStatus);
                }}
                className={`flex min-h-[340px] min-w-0 flex-col rounded-2xl border p-3 transition xl:min-h-[460px] ${
                  isOver
                    ? "border-brand-400 bg-brand-25/60 ring-2 ring-brand-500/30 dark:border-brand-500 dark:bg-brand-500/10"
                    : "border-gray-200 bg-gray-50/80 dark:border-gray-800 dark:bg-white/[0.02]"
                }`}
              >
                {/* COLUMN HEADER */}
                <div className="mb-3 flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className={`size-2.5 rounded-full ${meta.dotClass}`} />
                    <h3 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                      {meta.label}
                    </h3>
                  </div>
                  <Badge size="sm" color={meta.color}>
                    {columnTasks.length}
                  </Badge>
                </div>

                {/* COLUMN CARDS */}
                <div className="flex flex-1 flex-col gap-3">
                  {columnTasks.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 px-4 py-10 text-center dark:border-gray-800">
                      <p className="text-theme-xs text-gray-400 dark:text-gray-500">
                        No tasks in {meta.label}
                      </p>
                    </div>
                  ) : (
                    columnTasks.map((task) => {
                      const priorityMeta = PRIORITY_BADGE_MAP[
                        task.priority
                      ] ?? {
                        label: task.priority || "Medium",
                        color: "light" as BadgeColor,
                      };
                      const due = formatDueDate(task.dueDate, columnStatus);
                      const proj = getProjectInfo(
                        task.project as
                          | KanbanTask["project"]
                          | string
                          | undefined,
                      );
                      const subtasks = task.subtasks ?? [];
                      const doneSubtasks = subtasks.filter(
                        (s) => s.completed || s.isCompleted,
                      ).length;

                      return (
                        <div
                          key={task._id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedTaskId(task._id);
                            e.dataTransfer.effectAllowed = "move";
                          }}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverColumn(null);
                          }}
                          onClick={() => setSelectedTaskId(task._id)}
                          className={`group cursor-pointer rounded-xl border border-gray-200 bg-white p-3.5 shadow-theme-xs transition hover:border-brand-300 hover:shadow-theme-sm xl:cursor-grab xl:active:cursor-grabbing dark:border-gray-800 dark:bg-gray-900 dark:hover:border-brand-500/60 ${
                            draggedTaskId === task._id ? "opacity-50" : ""
                          }`}
                        >
                          {/* TOP META ROW */}
                          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge size="sm" color={priorityMeta.color}>
                                {priorityMeta.label}
                              </Badge>
                              {task.category && (
                                <span className="max-w-[110px] truncate rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-white/5 dark:text-gray-400">
                                  {task.category}
                                </span>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                              <button
                                type="button"
                                title="Edit task"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingTask(task);
                                }}
                                className="rounded-lg p-1.5 text-gray-500 hover:bg-brand-50 hover:text-brand-600 dark:text-gray-400 dark:hover:bg-brand-500/15 dark:hover:text-brand-400"
                              >
                                <Edit3 className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Delete task"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeletingTask(task);
                                }}
                                className="rounded-lg p-1.5 text-gray-500 hover:bg-error-50 hover:text-error-600 dark:text-gray-400 dark:hover:bg-error-500/15 dark:hover:text-error-500"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* TITLE & DESC */}
                          <h4 className="line-clamp-2 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                            {task.title}
                          </h4>
                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-theme-xs text-gray-500 dark:text-gray-400">
                              {task.description}
                            </p>
                          )}

                          {/* TAGS & PROJECT */}
                          {(proj?.name ||
                            (task.tags && task.tags.length > 0)) && (
                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              {proj?.name && (
                                <span className="max-w-[140px] truncate rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                                  {proj.name}
                                </span>
                              )}
                              {task.tags?.slice(0, 2).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600 dark:bg-white/5 dark:text-gray-400"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* FOOTER: DUE DATE + SUBTASKS + MOBILE MOVE */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5 dark:border-gray-800">
                            <div className="flex flex-wrap items-center gap-2.5 text-theme-xs">
                              <span
                                className={`inline-flex items-center gap-1 whitespace-nowrap ${
                                  due.isOverdue
                                    ? "font-medium text-error-600 dark:text-error-500"
                                    : "text-gray-500 dark:text-gray-400"
                                }`}
                              >
                                <Calendar className="size-3.5 shrink-0" />
                                {due.text}
                              </span>
                              {subtasks.length > 0 && (
                                <span className="inline-flex items-center gap-1 whitespace-nowrap text-gray-500 dark:text-gray-400">
                                  <CheckSquare className="size-3.5 shrink-0" />
                                  {doneSubtasks}/{subtasks.length}
                                </span>
                              )}
                            </div>

                            <select
                              aria-label={`Move ${task.title}`}
                              disabled={movingTaskId === task._id}
                              value={columnStatus}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                void handleMoveStatus(
                                  task,
                                  e.target.value as CanonicalTaskStatus,
                                )
                              }
                              className="max-w-full rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-[11px] font-medium text-gray-700 outline-none focus:border-brand-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                            >
                              {KANBAN_COLUMNS.map((statusOption) => (
                                <option key={statusOption} value={statusOption}>
                                  {statusOption}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE TASK MODAL */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Task"
        size="md"
      >
        <Suspense fallback={modalFallback}>
          <LazyCreateTaskForm onClose={() => setIsCreateModalOpen(false)} />
        </Suspense>
      </Modal>

      {/* TASK DETAILS MODAL */}
      <Modal
        isOpen={Boolean(selectedTaskId)}
        onClose={() => setSelectedTaskId(null)}
        title="Task Details"
      >
        {selectedTaskId && (
          <Suspense fallback={modalFallback}>
            <LazyTaskDetails
              taskId={selectedTaskId}
              onClose={() => setSelectedTaskId(null)}
            />
          </Suspense>
        )}
      </Modal>

      {/* EDIT TASK MODAL */}
      <Modal
        isOpen={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        title="Edit Task"
        size="lg"
      >
        {editingTask && (
          <Suspense fallback={modalFallback}>
            <LazyEditTaskForm
              task={editingTask}
              onClose={() => setEditingTask(null)}
            />
          </Suspense>
        )}
      </Modal>

      {/* DELETE CONFIRM MODAL */}
      <Modal
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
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
              {deletingTask?.title}
            </strong>
            ? This action cannot be undone.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDeletingTask(null)}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => void handleConfirmDelete()}
              className="inline-flex items-center gap-2 rounded-lg bg-error-600 px-4 py-2 text-sm font-medium text-white hover:bg-error-500 disabled:opacity-60"
            >
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default KanbanPage;


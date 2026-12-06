import React, { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { useAppDispatch } from "@/hooks/useAppStore";
import toast from "react-hot-toast";
import {
  Loader2,
  Trash2,
  CheckSquare,
  Plus,
  ClockIcon,
  AlertCircle,
  XCircle,
  Clock,
  CheckCircle2,
  Edit,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Modal } from "../ui/reusableComponents/index";
import {
  useGetTasksQuery,
  useDeleteTaskMutation,
  tasksApi,
} from "../../features/tasks/tasksApi";
import { useAuth } from "../../hooks/useAuth";
import useSocketEvents from "../../hooks/useSocketEvents";
import useSocketSync from "../../hooks/useSocketSync";

const LazyCreateTaskForm = lazy(() => import("../tasks/CreateTaskForm"));
const LazyEditTaskForm = lazy(() => import("../tasks/EditTaskForm"));
const LazyTaskDetails = lazy(() => import("../tasks/TaskDetails"));

const STATUS_CONFIG: Record<
  string,
  { icon: React.ElementType; colorClass: string; bgClass: string }
> = {
  "To Do": {
    icon: Clock,
    colorClass: "text-gray-500 dark:text-gray-400",
    bgClass: "bg-gray-100 dark:bg-gray-800",
  },
  "In Progress": {
    icon: AlertCircle,
    colorClass: "text-warning-500",
    bgClass: "bg-warning-50 dark:bg-warning-500/10",
  },
  Done: {
    icon: CheckCircle2,
    colorClass: "text-success-500",
    bgClass: "bg-success-50 dark:bg-success-500/10",
  },
  Blocked: {
    icon: XCircle,
    colorClass: "text-error-500",
    bgClass: "bg-error-50 dark:bg-error-500/10",
  },
};

export interface ProjectTaskListProps {
  projectId: string;
}

const ProjectTaskList: React.FC<ProjectTaskListProps> = ({ projectId }) => {
  const {
    data: tasksData,
    isLoading,
    refetch,
  } = useGetTasksQuery({ projectId });
  const [deleteTask] = useDeleteTaskMutation();

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [taskStatusFilter, setTaskStatusFilter] = useState("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isTaskDetailsOpen, setIsTaskDetailsOpen] = useState(false);
  const { on, emit, isConnected } = useSocketEvents();
  const dispatch = useAppDispatch();
  const { markSynced, clearSynced, shouldRefetch } = useSocketSync("getTasks");
  const tasks = (tasksData as any)?.data?.tasks || [];

  const { user } = useAuth();
  const currentUserId = user?._id;

  const filteredTasks =
    taskStatusFilter === "all"
      ? tasks
      : tasks.filter((t: any) => t.status === taskStatusFilter);

  const onTaskClick = (taskId: string) => {
    setSelectedTaskId(taskId);
    setIsTaskDetailsOpen(true);
  };

  const handleDeleteClick = async (taskId: string) => {
    try {
      await deleteTask(taskId).unwrap();
      toast.success("Task deleted!");
      clearSynced();
      setSelectedTask(null);
    } catch {
      toast.error("Failed to delete task.");
    }
  };

  const handleNewTask = useCallback(
    (newTask: any) => {
      if (newTask.project !== projectId?.toString()) return;

      const ownerId = newTask.owner?._id || newTask.owner;
      if (ownerId?.toString() === currentUserId?.toString()) return;

      markSynced();
      dispatch(
        tasksApi.util.updateQueryData(
          "getTasks" as any,
          { projectId } as any,
          (draft: any) => {
            if (!draft?.data?.tasks) return;
            draft.data.tasks.unshift(newTask);
          },
        ),
      );
      toast.success(
        `Task created and assigned to ${
          newTask.assignedTo?.name || "team member"
        }.`,
      );
    },
    [projectId, markSynced, dispatch, currentUserId],
  );

  const handleUpdateTask = useCallback(
    (updatedTask: any) => {
      if (updatedTask.project !== projectId?.toString()) return;

      const ownerId = updatedTask.owner?._id || updatedTask.owner;
      if (ownerId?.toString() === currentUserId?.toString()) return;

      markSynced();
      dispatch(
        tasksApi.util.updateQueryData(
          "getTasks" as any,
          { projectId } as any,
          (draft: any) => {
            if (!draft?.data?.tasks) return;
            const index = draft.data.tasks.findIndex(
              (t: any) => t._id === updatedTask._id,
            );
            if (index !== -1) {
              draft.data.tasks[index] = {
                ...draft.data.tasks[index],
                ...updatedTask,
              };
            }
          },
        ),
      );
    },
    [projectId, markSynced, dispatch, currentUserId],
  );

  const handleDeleteTaskEvent = useCallback(
    ({ taskId, projectId: eventProjectId }: any) => {
      if (eventProjectId !== projectId?.toString()) return;

      markSynced();
      dispatch(
        tasksApi.util.updateQueryData(
          "getTasks" as any,
          { projectId } as any,
          (draft: any) => {
            if (!draft?.data?.tasks) return;
            draft.data.tasks = draft.data.tasks.filter(
              (t: any) => t._id !== taskId,
            );
          },
        ),
      );
    },
    [projectId, markSynced, dispatch],
  );

  useEffect(() => {
    if (!projectId || !on || !emit) return;

    const joinAndListen = () => {
      emit("joinProjects", [projectId]);
      on("task:created", handleNewTask);
      on("task:updated", handleUpdateTask);
      on("task:deleted", handleDeleteTaskEvent);
    };

    if (isConnected) {
      joinAndListen();
    }

    const cleanupConnect = on("connect", () => {
      joinAndListen();
    });

    return () => {
      cleanupConnect();
      emit("leaveProject", projectId);
    };
  }, [
    projectId,
    on,
    emit,
    isConnected,
    handleNewTask,
    handleUpdateTask,
    handleDeleteTaskEvent,
  ]);

  useEffect(() => {
    if (shouldRefetch()) {
      refetch();
    }
  }, [projectId, shouldRefetch, refetch]);

  return (
    <>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800 dark:text-white/90">
            <CheckSquare className="size-5 text-brand-500" />
            Project Tasks
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-theme-xs font-semibold text-brand-500 dark:bg-brand-500/10">
              {tasks.length}
            </span>
          </h2>
          <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
            Track and manage tasks assigned to this project.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 sm:w-auto"
        >
          <Plus className="size-4" />
          Create Task
        </button>
      </div>

      {/* FILTER PILLS */}
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          { value: "all", label: "All", icon: CheckSquare },
          { value: "To Do", label: "To Do", icon: ClockIcon },
          { value: "In Progress", label: "In Progress", icon: AlertCircle },
          { value: "Done", label: "Done", icon: CheckSquare },
          { value: "Blocked", label: "Blocked", icon: XCircle },
        ].map((filter) => {
          const Icon = filter.icon;
          const isActive = taskStatusFilter === filter.value;
          const count =
            filter.value === "all"
              ? tasks.length
              : tasks.filter((t: any) => t.status === filter.value).length;

          return (
            <button
              key={filter.value}
              type="button"
              onClick={() => setTaskStatusFilter(filter.value)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-theme-xs font-medium transition ${
                isActive
                  ? "bg-brand-500 text-white shadow-theme-xs"
                  : "border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/5"
              }`}
            >
              <Icon className="size-3.5" />
              <span>{filter.label}</span>
              <span
                className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TASK LIST */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-7 animate-spin text-brand-500" />
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="py-12 text-center text-gray-500 dark:text-gray-400">
          <CheckSquare className="mx-auto mb-2 size-10 text-gray-300 dark:text-gray-600" />
          <p className="text-theme-sm font-medium">No tasks found in this view.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <AnimatePresence>
            {filteredTasks.map((task: any, i: number) => {
              const statusCfg =
                STATUS_CONFIG[task.status] || STATUS_CONFIG["To Do"];
              const Icon = statusCfg.icon;
              const progress =
                task.status === "In Progress"
                  ? 50
                  : task.status === "Done"
                    ? 100
                    : 0;

              return (
                <motion.div
                  key={task._id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  onClick={() => onTaskClick(task._id)}
                  className="group flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-3.5 transition hover:border-brand-300 sm:p-4 dark:border-gray-800 dark:bg-gray-900/40 dark:hover:border-brand-500/50"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${statusCfg.bgClass}`}
                    >
                      <Icon className={`size-4 ${statusCfg.colorClass}`} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                        {task.title}
                      </h4>
                      <p className="truncate text-theme-xs text-gray-500 dark:text-gray-400">
                        {task.description || "No description provided"}
                      </p>
                    </div>
                  </div>

                  <div className="hidden flex-col items-end sm:flex">
                    <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                      {progress}% complete
                    </p>
                    <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <div
                        className="h-full rounded-full bg-brand-500 transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="hidden text-theme-xs text-gray-500 md:block dark:text-gray-400">
                    {task.dueDate
                      ? new Date(task.dueDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })
                      : "No due date"}
                  </div>

                  <div className="flex items-center gap-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingTask(task);
                        setIsEditModalOpen(true);
                      }}
                      aria-label="Edit task"
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-brand-500 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-brand-400"
                    >
                      <Edit className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTask(task);
                      }}
                      aria-label="Delete task"
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-error-500 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-error-400"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* CREATE TASK MODAL */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Task"
        size="lg"
      >
        <Suspense
          fallback={
            <div className="p-6 text-center">
              <Loader2 className="mx-auto size-6 animate-spin text-brand-500" />
            </div>
          }
        >
          <LazyCreateTaskForm
            projectId={projectId}
            isProjectTask={true}
            onClose={() => setIsCreateModalOpen(false)}
          />
        </Suspense>
      </Modal>

      {/* EDIT TASK MODAL */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingTask(null);
        }}
        title="Edit Project Task"
        size="lg"
      >
        <Suspense
          fallback={
            <div className="p-6 text-center">
              <Loader2 className="mx-auto size-6 animate-spin text-brand-500" />
            </div>
          }
        >
          {editingTask && (
            <LazyEditTaskForm
              task={editingTask}
              projectId={projectId}
              isProjectTask={true}
              onClose={() => {
                setIsEditModalOpen(false);
                setEditingTask(null);
              }}
            />
          )}
        </Suspense>
      </Modal>

      {/* TASK DETAILS MODAL */}
      <Modal
        isOpen={isTaskDetailsOpen}
        onClose={() => {
          setIsTaskDetailsOpen(false);
          setSelectedTaskId(null);
        }}
        title="Task Details"
      >
        <Suspense
          fallback={
            <div className="p-8 text-center">
              <Loader2 className="mx-auto size-8 animate-spin text-brand-500" />
            </div>
          }
        >
          {selectedTaskId && (
            <LazyTaskDetails
              taskId={selectedTaskId}
              isProjectTask={true}
              projectId={projectId}
              onClose={() => {
                setIsTaskDetailsOpen(false);
                setSelectedTaskId(null);
              }}
            />
          )}
        </Suspense>
      </Modal>

      {/* DELETE CONFIRM MODAL */}
      {selectedTask && (
        <Modal
          isOpen={Boolean(selectedTask)}
          onClose={() => setSelectedTask(null)}
          title="Confirm Deletion"
          size="sm"
        >
          <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-md dark:border-gray-800 dark:bg-gray-900">
            <h4 className="text-base font-semibold text-gray-800 dark:text-white/90">
              Delete Task
            </h4>
            <p className="text-theme-sm text-gray-600 dark:text-gray-300">
              Are you sure you want to delete{" "}
              <strong className="text-gray-900 dark:text-white">
                {selectedTask.title}
              </strong>
              ? This action cannot be undone.
            </p>
            <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2 text-theme-sm font-medium text-gray-700 transition hover:bg-gray-50 sm:w-auto dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDeleteClick(selectedTask._id || selectedTask.id)
                }
                className="inline-flex w-full items-center justify-center rounded-lg bg-error-500 px-4 py-2 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-error-600 sm:w-auto"
              >
                Delete Task
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
};

export default ProjectTaskList;

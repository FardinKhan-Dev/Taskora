import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Loader2, Info, Edit, Trash2, Clock, CheckCircle2, AlertCircle, XCircle } from 'lucide-react';
import { useGetTasksQuery, useDeleteTaskMutation } from '../../features/tasks/tasksApi';
import toast from 'react-hot-toast';
import { Modal } from '../ui/reusableComponents/index';
import { motion } from 'framer-motion';

const LazyEditTaskForm = lazy(() => import('./EditTaskForm'));

const STATUS_CONFIG: Record<string, { icon: React.ElementType; color: string }> = {
  'To Do': { icon: Clock, color: 'gray' },
  'In Progress': { icon: AlertCircle, color: 'yellow' },
  Done: { icon: CheckCircle2, color: 'green' },
  Blocked: { icon: XCircle, color: 'red' },
};

export interface TaskListProps {
  onTaskClick: (taskId: string) => void;
  statusFilter?: string;
  onTaskCountsUpdate?: (counts: Record<string, number>) => void;
  emptyState?: React.ReactNode;
}

const TaskList: React.FC<TaskListProps> = ({
  onTaskClick,
  statusFilter,
  onTaskCountsUpdate,
  emptyState,
}) => {
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const { data, isLoading, isError, error } = useGetTasksQuery();
  const [deleteTask] = useDeleteTaskMutation();
  const tasks = (data as any)?.data?.tasks || [];

  // Update counts
  useEffect(() => {
    if (tasks.length && onTaskCountsUpdate) {
      const counts = tasks.reduce(
        (acc: Record<string, number>, t: any) => {
          const status = t.status || 'To Do';
          acc[status] = (acc[status] || 0) + 1;
          acc.all = (acc.all || 0) + 1;
          return acc;
        },
        { all: 0 }
      );
      onTaskCountsUpdate(counts);
    }
  }, [tasks, onTaskCountsUpdate]);

  const filteredTasks = statusFilter ? tasks.filter((t: any) => t.status === statusFilter) : tasks;

  const handleDelete = async (id: string) => {
    try {
      await deleteTask(id).unwrap();
      toast.success('Task deleted');
      setSelectedTask(null);
    } catch {
      toast.error('Failed to delete');
    }
  };

  // LOADING
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12 bg-white dark:bg-[#18181b] rounded-xl border border-gray-200 dark:border-gray-700">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  // ERROR
  if (isError) {
    return (
      <div className="p-6 text-center text-red-600 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
        <Info className="w-5 h-5 mx-auto mb-2" />
        {(error as any)?.data?.message || 'Failed to load tasks'}
      </div>
    );
  }

  // EMPTY
  if (!filteredTasks.length) return <>{emptyState}</>;

  return (
    <>
      <div className="space-y-3">
        {filteredTasks.map((task: any, i: number) => {
          const status = STATUS_CONFIG[task.status] || STATUS_CONFIG['To Do'];
          const Icon = status.icon;
          const progress = task.status === 'In Progress' ? 50 : task.status === 'Done' ? 100 : 0;
          return (
            <motion.div
              key={task._id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => onTaskClick(task._id)}
              className="group flex items-center justify-between p-4 bg-[#F9FAFB] dark:bg-[#18181b] rounded-xl border border-gray-200 dark:border-gray-700 hover:border-blue-500 hover:shadow-sm transition-all cursor-pointer"
            >
              {/* LEFT: Task Info */}
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="flex-shrink-0">
                  <Icon className={`w-5 h-5 text-${status.color}-600`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-gray-900 dark:text-white truncate">
                    {task.title}
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                    {task.description || 'No description'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end mr-5">
                <p className="text-xs text-gray-500 dark:text-gray-400">{progress}% complete</p>
                <div className="w-28 h-2 bg-gray-300 dark:bg-gray-700 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* CENTER: Due Date */}
              <div className="hidden sm:block text-sm text-gray-500 dark:text-gray-400">
                {task.dueDate
                  ? new Date(task.dueDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })
                  : 'No due date'}
              </div>

              {/* RIGHT: Actions */}
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingTask(task);
                    setIsEditModalOpen(true);
                  }}
                  className="p-1.5 ml-2 text-blue-600 hover:bg-blue-200 dark:hover:bg-blue-700/20 rounded-lg"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTask(task);
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* DELETE CONFIRM MODAL */}
      <Modal
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title="Delete Task"
        size="sm"
      >
        <div className="p-5 space-y-4 bg-white dark:bg-[#18181b] rounded-xl shadow-md transition hover:shadow-lg border border-gray-200 dark:border-gray-700">
          <p className="text-gray-700 dark:text-gray-300">
            Are you sure you want to delete <strong>{selectedTask?.title}</strong>? This action
            cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setSelectedTask(null)}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={() => handleDelete(selectedTask?._id)}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>

      {/* EDIT MODAL */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingTask(null);
        }}
        title="Edit Task"
        size="lg"
      >
        <Suspense
          fallback={
            <div className="p-8 text-center">
              <Loader2 className="w-6 h-6 animate-spin mx-auto" />
            </div>
          }
        >
          {editingTask && (
            <LazyEditTaskForm task={editingTask} onClose={() => setIsEditModalOpen(false)} />
          )}
        </Suspense>
      </Modal>
    </>
  );
};

export default TaskList;

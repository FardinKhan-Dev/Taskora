import React, { useState, lazy, Suspense } from 'react';
import { Plus, ListChecks, Loader2, CheckCircle2, Clock, AlertCircle, XCircle } from 'lucide-react';
import TaskList from '@/components/tasks/TaskList';
import { Modal } from '@/components/ui/reusableComponents';
import PageMeta from '@/components/common/PageMeta';
import type { TaskStatus } from '@/types';

const LazyCreateTaskForm = lazy(() => import('@/components/tasks/CreateTaskForm'));
const LazyTaskDetails = lazy(() => import('@/components/tasks/TaskDetails'));

// Status config with icons & colors mapped to the strict TaskStatus type
const STATUS_TABS: Array<{ id: TaskStatus | 'all', label: string, icon: React.ElementType, color: string }> = [
  { id: 'all', label: 'All Tasks', icon: ListChecks, color: 'blue' },
  { id: 'todo', label: 'To Do', icon: Clock, color: 'gray' },
  { id: 'in_progress', label: 'In Progress', icon: AlertCircle, color: 'yellow' },
  { id: 'completed', label: 'Completed', icon: CheckCircle2, color: 'green' },
  { id: 'cancelled', label: 'Cancelled', icon: XCircle, color: 'red' },
];

const TasksPage: React.FC = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TaskStatus | 'all'>('all');
  const [taskCounts, setTaskCounts] = useState<Record<string, number>>({});

  const closeDetailsModal = () => setSelectedTaskId(null);

  const SuspenseFallback = (
    <div className="p-10 text-center text-gray-500 dark:text-gray-400">
      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3" />
      Loading tasks...
    </div>
  );

  const EmptyState = ({ status }: { status: TaskStatus | 'all' }) => {
    const tabConfig = STATUS_TABS.find(t => t.id === status);
    const Icon = tabConfig?.icon;

    return (
      <div className="text-center py-16 px-6">
        <div className="bg-gray-100 dark:bg-white/[0.03] border border-gray-200 dark:border-gray-800 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
          {Icon && <Icon className="w-10 h-10 text-gray-400 dark:text-gray-500" />}
        </div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-white/90 mb-2">
          {status === 'all' ? 'No tasks yet' : `No ${tabConfig?.label.toLowerCase() || status} tasks`}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {status === 'all'
            ? 'Create your first AI-powered task to get started!'
            : 'All tasks in this status are complete or moved.'}
        </p>
      </div>
    );
  };

  return (
    <>
      <PageMeta title="Tasks | Task Management" description="Manage your AI-powered tasks" />

      {/* Header */}
      <div className="flex sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white/90 flex items-center gap-3">
            <ListChecks className="w-8 h-8 text-brand-500" />
            My Tasks
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            Manage and track all your AI-powered tasks in one place
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 bg-brand-500 hover:bg-brand-600 text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 group md:w-auto md:h-auto md:px-5 md:py-2.5 md:rounded-xl md:static md:bottom-auto md:right-auto"
        >
          {/* Icon (always visible) */}
          <Plus className="w-6 h-6 md:hidden" />

          {/* Text + Icon (desktop only) */}
          <span className="hidden md:flex items-center gap-2 font-medium text-sm">
            <Plus className="w-4 h-4" />
            Create Task
          </span>
        </button>
      </div>

      {/* Status Tabs */}
      <div className="mb-6 border-b border-gray-200 dark:border-gray-800">
        <nav className="flex space-x-8 overflow-x-auto scrollbar-hide" aria-label="Tabs">
          {STATUS_TABS.map((tab) => {
            const Icon = tab.icon;
            const count = taskCounts[tab.id] || 0;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-3 px-1 border-b-2 font-medium text-sm transition-all whitespace-nowrap ${
                  isActive
                    ? `border-brand-500 text-brand-500`
                    : `border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300`
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? `text-${tab.color}-500` : 'text-gray-400'}`} />
                <span>{tab.label}</span>
                {count > 0 && (
                  <span
                    className={`ml-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      isActive
                        ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400'
                        : 'bg-gray-100 text-gray-600 dark:bg-white/[0.05] dark:text-gray-300'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Task List with Status Filter */}
      <Suspense fallback={SuspenseFallback}>
        <TaskList
          statusFilter={activeTab === 'all' ? undefined : activeTab}
          onTaskClick={setSelectedTaskId}
          onTaskCountsUpdate={setTaskCounts}
          emptyState={<EmptyState status={activeTab} />}
        />
      </Suspense>

      {/* Create Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Define New AI Task"
        size="md"
      >
        <Suspense fallback={SuspenseFallback}>
          <LazyCreateTaskForm onClose={() => setIsCreateModalOpen(false)} />
        </Suspense>
      </Modal>

      {/* Details Modal */}
      <Modal
        isOpen={!!selectedTaskId}
        onClose={closeDetailsModal}
        title="Task Details"
      >
        {selectedTaskId && (
          <Suspense fallback={SuspenseFallback}>
            <LazyTaskDetails taskId={selectedTaskId} />
          </Suspense>
        )}
      </Modal>
    </>
  );
};

export default TasksPage;

import React, { Suspense, lazy, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Kanban, List, ListChecks, Loader2, Plus, Search } from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PageMeta from "@/components/common/PageMeta";
import TaskList from "@/components/tasks/TaskList";
import {
  KANBAN_COLUMNS,
  TASK_STATUS_META,
  type CanonicalTaskStatus,
} from "@/components/tasks/taskMeta";
import Badge from "@/components/ui/badge/Badge";
import { Modal } from "@/components/ui/reusableComponents";

const LazyCreateTaskForm = lazy(
  () => import("@/components/tasks/CreateTaskForm"),
);
const LazyTaskDetails = lazy(() => import("@/components/tasks/TaskDetails"));

type TabStatus = CanonicalTaskStatus | "all";

const STATUS_TABS: Array<{ id: TabStatus; label: string }> = [
  { id: "all", label: "All Tasks" },
  ...KANBAN_COLUMNS.map((status) => ({
    id: status,
    label: TASK_STATUS_META[status].label,
  })),
];

const TasksPage: React.FC = () => {
  const navigate = useNavigate();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [taskCounts, setTaskCounts] = useState<Record<string, number>>({});

  const SuspenseFallback = (
    <div className="p-10 text-center text-gray-500 dark:text-gray-400">
      <Loader2 className="mx-auto mb-3 size-6 animate-spin text-brand-500" />
      Loading tasks...
    </div>
  );

  const EmptyState = ({ status }: { status: TabStatus }) => {
    const meta = status === "all" ? null : TASK_STATUS_META[status];
    const Icon = meta?.icon ?? ListChecks;

    return (
      <div className="px-6 py-16 text-center">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.03]">
          <Icon className="size-8 text-gray-400 dark:text-gray-500" />
        </div>
        <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
          {status === "all"
            ? "No matching tasks found"
            : `No ${meta?.label.toLowerCase() || status} tasks`}
        </h3>
        <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
          {status === "all"
            ? "Create a task or adjust your search and filters."
            : "Move a task into this status or switch to another tab."}
        </p>
      </div>
    );
  };

  return (
    <>
      <PageMeta
        title="Tasks | Taskora"
        description="Manage and track your tasks in list view"
      />
      <PageBreadcrumb pageTitle="Tasks" />

      {/* TOP TOOLBAR CARD */}
      <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-white/3">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
                My Tasks
              </h2>
              <Badge size="sm" color="primary">
                {taskCounts.all ?? 0} total
              </Badge>
            </div>
            <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
              Filter by status, update progress directly, or switch to Kanban
              board
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* View Switcher */}
            <div className="inline-flex rounded-xl border border-gray-200 bg-gray-100 p-1 dark:border-gray-800 dark:bg-gray-900">
              <button
                type="button"
                aria-current="page"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-theme-xs font-medium text-gray-900 shadow-theme-xs dark:bg-gray-800 dark:text-white"
              >
                <List className="size-4 text-brand-500" />
                List
              </button>
              <button
                type="button"
                onClick={() => navigate("/tasks/kanban")}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-theme-xs font-medium text-gray-600 transition hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              >
                <Kanban className="size-4" />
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

        {/* SEARCH + PRIORITY + STATUS TABS */}
        <div className="mt-4 flex flex-col gap-4 border-t border-gray-100 pt-4 dark:border-gray-800">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

          <nav
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
            aria-label="Task Status Tabs"
          >
            {STATUS_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const count = taskCounts[tab.id] || 0;
              const meta = tab.id === "all" ? null : TASK_STATUS_META[tab.id];

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-theme-xs font-medium transition ${
                    isActive
                      ? "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200/70 hover:text-gray-800 dark:bg-white/5 dark:text-gray-400 dark:hover:text-gray-200"
                  }`}
                >
                  {meta && (
                    <span className={`size-2 rounded-full ${meta.dotClass}`} />
                  )}
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                      isActive
                        ? "bg-white text-brand-600 dark:bg-brand-500/20 dark:text-brand-300"
                        : "bg-white/80 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* TASK LIST */}
      <TaskList
        statusFilter={activeTab === "all" ? undefined : activeTab}
        priorityFilter={priorityFilter}
        searchQuery={searchQuery}
        onTaskClick={setSelectedTaskId}
        onTaskCountsUpdate={setTaskCounts}
        emptyState={<EmptyState status={activeTab} />}
      />

      {/* CREATE MODAL */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Task"
        size="md"
      >
        <Suspense fallback={SuspenseFallback}>
          <LazyCreateTaskForm onClose={() => setIsCreateModalOpen(false)} />
        </Suspense>
      </Modal>

      {/* DETAILS MODAL */}
      <Modal
        isOpen={Boolean(selectedTaskId)}
        onClose={() => setSelectedTaskId(null)}
        title="Task Details"
      >
        {selectedTaskId && (
          <Suspense fallback={SuspenseFallback}>
            <LazyTaskDetails
              taskId={selectedTaskId}
              onClose={() => setSelectedTaskId(null)}
            />
          </Suspense>
        )}
      </Modal>
    </>
  );
};

export default TasksPage;

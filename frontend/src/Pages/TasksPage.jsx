import React, { useState, lazy, Suspense } from 'react';
import { Plus, ListChecks, Loader2, CheckCircle2, Clock, AlertCircle, XCircle } from 'lucide-react';
import MainLayout from '../components/layout/MainLayout';
import TaskList from '../components/tasks/TaskList';
import { Button, Modal } from '../components/ui/reusableComponents/index';

const LazyCreateTaskForm = lazy(() => import('../components/tasks/CreateTaskForm'));
const LazyTaskDetails = lazy(() => import('../components/tasks/TaskDetails'));

// Status config with icons & colors
const STATUS_TABS = [
    { id: 'all', label: 'All Tasks', icon: ListChecks, color: 'blue' },
    { id: 'To Do', label: 'To Do', icon: Clock, color: 'gray' },
    { id: 'In Progress', label: 'In Progress', icon: AlertCircle, color: 'yellow' },
    { id: 'Done', label: 'Done', icon: CheckCircle2, color: 'green' },
    { id: 'Blocked', label: 'Blocked', icon: XCircle, color: 'red' },
];

const TasksPage = () => {
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedTaskId, setSelectedTaskId] = useState(null);
    const [activeTab, setActiveTab] = useState('all');
    const [taskCounts, setTaskCounts] = useState({});

    const closeDetailsModal = () => setSelectedTaskId(null);

    const SuspenseFallback = (
        <div className="p-10 text-center text-gray-500 dark:text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3" />
            Loading tasks...
        </div>
    );

    const EmptyState = ({ status }) => (
        <div className="text-center py-16 px-6">
            <div className="bg-gray-100 dark:bg-gray-800 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4">
                {STATUS_TABS.find(t => t.id === status)?.icon &&
                    React.createElement(STATUS_TABS.find(t => t.id === status).icon, { className: "w-12 h-12 text-gray-400" })
                }
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                {status === 'all' ? 'No tasks yet' : `No ${status} tasks`}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
                {status === 'all'
                    ? 'Create your first AI-powered task to get started!'
                    : 'All tasks in this status are complete or moved.'}
            </p>
        </div>
    );

    return (
        <MainLayout>
            {/* Header */}
            <div className="flex sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-4xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                        <ListChecks className="w-9 h-9 text-blue-600 dark:text-blue-400" />
                        My Tasks
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-2">
                        Manage and track all your AI-powered tasks in one place
                    </p>
                </div>

                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 group md:w-auto md:h-auto md:px-5 md:py-2.5 md:rounded-xl md:static md:bottom-auto md:right-auto">
                    {/* Icon (always visible) */}
                    <Plus className="w-6 h-6 md:hidden" />

                    {/* Text + Icon (desktop only) */}
                    <span className="hidden md:flex items-center gap-2 font-medium">
                        <Plus className="w-5 h-5" />
                        Create Task
                    </span>
                </button>
            </div>

            {/* Status Tabs */}
            <div className="mb-8 border-b border-gray-200 dark:border-gray-700">
                <nav className="flex space-x-8 overflow-x-auto scrollbar-hide" aria-label="Tabs">
                    {STATUS_TABS.map((tab) => {
                        const Icon = tab.icon;
                        const count = taskCounts[tab.id] || 0;
                        const isActive = activeTab === tab.id;

                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 py-3 px-1 border-b-2 font-medium text-sm transition-all whitespace-nowrap ${isActive
                                    ? `border-blue-600 text-blue-600 dark:text-blue-400`
                                    : `border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300`
                                    }`}
                            >
                                <Icon className={`w-4 h-4 ${isActive ? `text-${tab.color}-600` : 'text-gray-400'
                                    }`} />
                                <span>{tab.label}</span>
                                {count > 0 && (
                                    <span className={`ml-1 px-2 py-0.5 rounded-full text-xs font-medium ${isActive
                                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                                        : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                        }`}>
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
                    statusFilter={activeTab === 'all' ? null : activeTab}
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
        </MainLayout>
    );
};

export default TasksPage;
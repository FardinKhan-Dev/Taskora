import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { Loader2, Trash2, CheckSquare, Info, Plus, ClockIcon, AlertCircle, XCircle, LoaderCircle, Clock, CheckCircle2, Edit } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Modal } from '../ui/reusableComponents/index';
import { useGetTasksQuery, useDeleteTaskMutation, tasksApi } from '../../features/tasks/tasksApi';
import { useAuth } from '../../hooks/useAuth';
import useSocketEvents from '../../hooks/useSocketEvents';
import useSocketSync from '../../hooks/useSocketSync';

const LazyCreateTaskForm = lazy(() => import('../tasks/CreateTaskForm'));
const LazyEditTaskForm = lazy(() => import('../tasks/EditTaskForm'));
const LazyTaskDetails = lazy(() => import('../tasks/TaskDetails'));

const STATUS_CONFIG = {
    'To Do': { icon: Clock, color: 'gray' },
    'In Progress': { icon: AlertCircle, color: 'yellow' },
    'Done': { icon: CheckCircle2, color: 'green' },
    'Blocked': { icon: XCircle, color: 'red' },
};


const ProjectTaskList = ({ projectId }) => {
    const { data: tasksData, isLoading, isError, refetch } = useGetTasksQuery({ projectId });
    const [deleteTask, { isLoading: isDeleting }] = useDeleteTaskMutation();

    const [selectedTaskId, setSelectedTaskId] = useState(null);
    const [selectedTask, setSelectedTask] = useState(null)
    const [editingTask, setEditingTask] = useState(null);
    const [taskStatusFilter, setTaskStatusFilter] = useState('all');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isTaskDetailsOpen, setIsTaskDetailsOpen] = useState(false);
    const { on, emit, isConnected } = useSocketEvents();
    const dispatch = useDispatch();
    const { markSynced, clearSynced, shouldRefetch } = useSocketSync('getTasks');
    const tasks = tasksData?.data?.tasks || [];


    const { user } = useAuth();
    const currentUserId = user.id;

    const filteredTasks = taskStatusFilter === 'all'
        ? tasks
        : tasks.filter(t => t.status === taskStatusFilter);


    const handleCreateSuccess = () => {
        setIsCreateModalOpen(false);
        clearSynced()
    };

    const onTaskClick = (taskId) => {
        setSelectedTaskId(taskId);
        setIsTaskDetailsOpen(true);
    };

    const handleDeleteClick = async (taskId) => {
        try {
            await deleteTask(taskId).unwrap();
            toast.success('Task deleted!');
            clearSynced()
            setSelectedTask(null)
        } catch (err) {
            toast.error('Failed to delete task.');
        }
    };

    const handleEditSuccess = () => {
        setIsEditModalOpen(false);
        setEditingTask(null);
        clearSynced()
    };


    const handleNewTask = useCallback((newTask) => {
        if (newTask.project !== projectId?.toString()) return;

        const ownerId = newTask.owner?.id || newTask.owner._id || newTask.owner;
        if (ownerId?.toString() === currentUserId?.toString()) return;

        markSynced();
        dispatch(tasksApi.util.updateQueryData('getTasks', { projectId }, (draft) => {
            if (!draft?.data?.tasks) return;
            draft.data.tasks.unshift(newTask);
        }));
        toast.success(`A task has created and assigned to ${newTask.assignedTo.name}.`);
    },
        [projectId, markSynced, dispatch, currentUserId]
    );

    const handleUpdateTask = useCallback((updatedTask) => {
        if (updatedTask.project !== projectId?.toString()) return;

        console.log(updatedTask);

        const ownerId = updatedTask.owner?.id || updatedTask.owner._id || updatedTask.owner;
        if (ownerId?.toString() === currentUserId?.toString()) return;

        markSynced();

        dispatch(tasksApi.util.updateQueryData('getTasks', { projectId }, (draft) => {
            const index = draft.data.tasks.findIndex(t => t._id === updatedTask._id);
            if (index !== -1) {
                draft.data.tasks[index] = updatedTask;
            }
        }));
        toast.success(`A task has been updated: ${updatedTask.title}.`);
    },
        [projectId, dispatch, markSynced, currentUserId]
    );


    const handleDeleteTask = useCallback((deletedTask) => {
        if (deletedTask.project !== projectId?.toString()) return;

        const ownerId = deletedTask.owner?.id || deletedTask.owner._id || deletedTask.owner;
        if (ownerId?.toString() === currentUserId?.toString()) return;

        markSynced();

        dispatch(tasksApi.util.updateQueryData('getTasks', { projectId }, (draft) => {
            const index = draft.data.tasks.findIndex(t => t._id === deletedTask._id);
            if (index !== -1) draft.data.tasks.splice(index, 1);
        }));
        toast.success(`${deletedTask.title} has been deleted.`);
    }, [projectId, dispatch, markSynced, currentUserId]);


    useEffect(() => {
        if (!projectId || !on || !emit) return;

        const unsubs = [];

        const joinAndListen = () => {
            console.log(`Socket connected — ProjectTaskList joining Project ID: ${projectId}`);
            emit('joinProjects', [projectId]);

            unsubs.push(on('newTask', handleNewTask));
            unsubs.push(on('taskUpdated', handleUpdateTask));
            unsubs.push(on('taskDeleted', handleDeleteTask));
        };

        if (isConnected) {
            joinAndListen();
        }

        const cleanupConnect = on('connect', () => {
            console.log('🔄 Socket connected/reconnected - ProjectTaskList joining');
            // Clear previous listeners before re-registering
            unsubs.forEach(u => u());
            unsubs.length = 0;
            joinAndListen();
        });
        unsubs.push(cleanupConnect);

        return () => {
            console.log(`Socket: Leaving Project ID: ${projectId}`);
            unsubs.forEach(u => u());
            emit('leaveProject', projectId);
        };
    }, [projectId, on, emit, isConnected, handleNewTask, handleUpdateTask, handleDeleteTask]);


    useEffect(() => {
        if (shouldRefetch()) {
            refetch();
        }
    }, [projectId, shouldRefetch]);

    if (isError) {
        return (
            <div className="p-4 text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg flex items-center">
                <Info className="w-5 h-5 mr-2" /> Failed to load tasks for this project.
            </div>
        );
    }

    return (
        <>
            <div className="mb-6 space-y-4">
                {/* TOP ROW */}
                <div className="flex items-center justify-between">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-2"
                    >
                        <CheckSquare className="w-5 h-5 text-green-600 dark:text-green-400" />
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                            Tasks <span className="text-sm font-medium text-gray-500 dark:text-gray-400">({tasks.length})</span>
                        </h2>
                    </motion.div>

                    {/* CREATE TASK BUTTON */}
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setIsCreateModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium shadow-md transition-all duration-200"
                    >
                        <Plus className="w-4 h-4" />
                        Create Task
                    </motion.button>
                </div>

                {/* PILL FILTERS */}
                <div className="flex flex-wrap gap-2">
                    {[
                        { value: 'all', label: 'All', icon: CheckSquare, color: 'gray' },
                        { value: 'To Do', label: 'To Do', icon: ClockIcon, color: 'yellow' },
                        { value: 'In Progress', label: 'In Progress', icon: AlertCircle, color: 'blue' },
                        { value: 'Done', label: 'Done', icon: CheckSquare, color: 'green' },
                        { value: 'Blocked', label: 'Blocked', icon: XCircle, color: 'red' },
                    ].map((filter) => {
                        const Icon = filter.icon;
                        const isActive = taskStatusFilter === filter.value;
                        const count = filter.value === 'all'
                            ? tasks.length
                            : tasks.filter(t => t.status === filter.value).length;

                        const colorClasses = {
                            gray: isActive ? 'bg-gray-700 text-white' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
                            yellow: isActive ? 'bg-yellow-700 text-white' : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-400',
                            blue: isActive ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
                            green: isActive ? 'bg-green-600 text-white' : 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
                            red: isActive ? 'bg-red-600 text-white' : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
                        };

                        return (
                            <motion.button
                                key={filter.value}
                                onClick={() => setTaskStatusFilter(filter.value)}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className={`
                  flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
                  transition-all duration-200 shadow-sm
                  ${colorClasses[filter.color]}
                `}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{filter.label}</span>
                                <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-white/70 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                                    }`}>
                                    {count}
                                </span>
                            </motion.button>
                        );
                    })}
                </div>
            </div>

            {/* TASK LIST */}
            {isLoading ? (
                <div className="flex items-center justify-center p-10">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                </div>
            ) : filteredTasks.length === 0 ? (
                <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                    <CheckSquare className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                    <p>No tasks found.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    <AnimatePresence>
                        {filteredTasks.map((task, i) => {
                            const status = STATUS_CONFIG[task.status] || STATUS_CONFIG['To Do'];
                            const Icon = status.icon;
                            const progress = task.status === "In Progress" ? 50 : (task.status === "Done" ? 100 : 0);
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
                                            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${progress}%` }} />
                                        </div>
                                    </div>

                                    {/* CENTER: Due Date */}
                                    <div className="hidden sm:block text-sm text-gray-500 dark:text-gray-400">
                                        {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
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
                <Suspense fallback={<div className="p-6 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto dark:text-white" /></div>}>
                    <LazyCreateTaskForm
                        projectId={projectId}
                        isProjectTask={true}
                        onSuccess={handleCreateSuccess}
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
                <Suspense fallback={<div className="p-6 text-center"><LoaderCircle className="w-6 h-6 animate-spin mx-auto dark:text-white" /></div>}>
                    {editingTask && (
                        <LazyEditTaskForm
                            task={editingTask}
                            projectId={projectId}
                            isProjectTask={true}
                            onSuccess={handleEditSuccess}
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
                <Suspense fallback={
                    <div className="p-8 text-center">
                        <LoaderCircle className="w-8 h-8 animate-spin mx-auto dark:text-white" />
                    </div>
                }>
                    {selectedTaskId && (
                        <LazyTaskDetails
                            taskId={selectedTaskId}
                            isProjectTask={true}
                            projectId={projectId}
                            onUpdate={() => {
                                refetch();
                                setIsTaskDetailsOpen(false);
                            }}
                            onClose={() => setIsTaskDetailsOpen(false)}
                        />
                    )}
                </Suspense>
            </Modal>
            {selectedTask && (
                <Modal
                    isOpen={!!selectedTask}
                    onClose={() => setSelectedTask(null)}
                    title="Confirm Deletion"
                    size="sm"
                >
                    <div className="space-y-4 bg-white dark:bg-[#18181b] p-5 rounded-xl shadow-md transition hover:shadow-lg border border-gray-200 dark:border-gray-700">
                        <p className="text-gray-700 dark:text-gray-300">
                            Are you sure you want to delete <strong>{selectedTask.title}</strong>?
                            This action cannot be undone.
                        </p>
                        <div className="flex justify-end gap-3 pt-3">
                            <button
                                onClick={() => setSelectedTask(null)}
                                className="px-4 py-2 cursor-pointer bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 transition"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleDeleteClick(selectedTask.id)}
                                className="px-4 py-2 cursor-pointer bg-red-600 text-white rounded-md hover:bg-red-700 transition"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </Modal>
            )}
        </>
    );
};

export default ProjectTaskList;
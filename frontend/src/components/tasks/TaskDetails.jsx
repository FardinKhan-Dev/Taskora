import React, { useState, useEffect, useCallback, lazy, Suspense, useRef } from 'react';
import {
    Loader2, Info, Calendar, Clock, Edit, CheckSquare, Zap, Tag, AlertCircle, User,
    ChevronDown, ChevronUp, Edit2, Check, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useDispatch } from 'react-redux';
import { useGetTaskQuery, useUpdateSubtaskMutation, useGenerateSubtasksMutation, tasksApi } from '../../features/tasks/tasksApi';
import { Modal } from '../ui/reusableComponents/index';
import useSocketEvents from '../../hooks/useSocketEvents';
import { motion, AnimatePresence } from 'framer-motion';

const TaskDetails = ({ taskId, isProjectTask = false, projectId = null }) => {
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isSubtasksOpen, setIsSubtasksOpen] = useState(true);

    const LazyEditTaskForm = lazy(() => import('./EditTaskForm'));

    const { data, isLoading, isError, error } = useGetTaskQuery(taskId);
    const task = data?.data?.task




    const [updateSubtask, { isLoading: isUpdatingSubtask }] = useUpdateSubtaskMutation();
    const [generateSubtasks, { isLoading: isGenerating }] = useGenerateSubtasksMutation();

    const handleGenerateSubtasks = async () => {
        try {
            await generateSubtasks(taskId).unwrap();
            toast.success("Subtasks generated successfully!");
            setIsSubtasksOpen(true);
        } catch (error) {
            console.error(error);
            toast.error("Failed to generate subtasks.");
        }
    };

    const { on } = useSocketEvents();
    const dispatch = useDispatch();

    const handleAnalysisComplete = useCallback((data) => {
        console.log("Payload", data);

        if (data.taskId === taskId) {

            // 1. Update the 'getTask' query cache for the specific taskId
            dispatch(
                tasksApi.util.updateQueryData('getTask', taskId, (draft) => {
                    // CRITICAL: Check the structure of your API response.
                    // Assuming data is nested like: { data: { task: {...} } }
                    if (draft.data && draft.data.task) {
                        const analysis = data.analysis;

                        // Apply the AI suggestions directly to the cached task object
                        draft.data.task.priority = analysis.priority;
                        draft.data.task.category = analysis.category;
                        draft.data.task.tags = analysis.tags;
                        // Assuming you have a field for the suggested description/subtasks
                        draft.data.task.description = analysis.description; // Or a specific AI field

                        // You should also update the subtasks field if the AI generated them
                        // draft.data.task.subtasks = analysis.subtasks; // <-- Uncomment if your payload sends subtasks

                        toast.success('🧠 AI analysis complete! Details updated.');
                    }
                })
            );
        }
    }, [taskId, dispatch]);

    useEffect(() => {
        if (!taskId) return;
        const cleanup = [
            on('task:analysis_complete', handleAnalysisComplete),
        ];
        return () => cleanup.forEach(c => c());
    }, [taskId, on, handleAnalysisComplete]);

    const handleSubtaskToggle = async (subtaskId, currentCompletedStatus) => {
        if (isUpdatingSubtask) return;
        try {
            await updateSubtask({ taskId, subtaskId, completed: !currentCompletedStatus }).unwrap();
            toast.success(!currentCompletedStatus ? "Subtask completed!" : "Subtask reopened.");
        } catch {
            toast.error("Failed to update subtask.");
        }
    };

    const subtasks = task?.subtasks || [];
    const completedCount = subtasks.filter(s => s.completed).length;
    const progress = subtasks.length > 0 ? (completedCount / subtasks.length) * 100 : 0;

    const getDueProgress = () => {
        const created = new Date(task.createdAt).getTime();
        const due = new Date(task.dueDate).getTime();
        const now = Date.now();
        const total = due - created;
        const elapsed = now - created;
        return Math.min(Math.max(elapsed / total, 0), 1);
    };

    const getBadgeColor = (type, value) => {
        const colors = {
            status: {
                'To Do': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
                'In Progress': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
                'Done': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
                'Review': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
                'Blocked': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
            },
            priority: {
                'Low': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
                'Medium': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
                'High': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
                'Urgent': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
            }
        };
        return colors[type][value] || colors.status['To Do'];
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-10 text-gray-500 dark:text-gray-400">
                <Loader2 className="w-6 h-6 animate-spin mr-3" />
                Loading task...
            </div>
        );
    }

    if (isError || !task) {
        return (
            <div className="p-4 text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800 flex items-center">
                <Info className="w-5 h-5 mr-2" /> {error?.data?.message || 'Task not found.'}
            </div>
        );
    }

    return (
        <>
            <div className="p-6 bg-[#1a1a1a] rounded-2xl">
                {/* LEFT COLUMN: Task Info */}
                <div className="space-y-5">
                    {/* Title */}
                    <div className="flex items-start justify-between">
                        <div className="flex-1 pr-10">
                            <h2 className="text-2xl font-bold text-white flex items-center gap-2 group">
                                {task.title}
                            </h2>
                        </div>
                        <button
                            onClick={() => setIsEditModalOpen(true)}
                            className="p-2 rounded-lg text-blue-400 hover:bg-gray-700 transition"
                        >
                            <Edit className="w-5 h-5" />
                        </button>
                    </div>
                    {/* Top-Right: Assigned To (Only for Project Tasks) */}
                    {isProjectTask && task.assignedTo && (
                        <div className="w-fit flex items-center gap-2 bg-[#2a2a2a] px-3 py-1.5 rounded-full border border-gray-700 text-xs font-medium text-gray-300">
                            <span>{task.assignedTo.name}</span>
                            {task.assignedTo.avatar ? (
                                <img src={task.assignedTo.avatar} alt={task.assignedTo.name} className="w-6 h-6 rounded-full" />
                            ) : (
                                <div className="w-6 h-6 rounded-full bg-gray-600 flex items-center justify-center">
                                    <User className="w-4 h-4 text-gray-400" />
                                </div>
                            )}
                        </div>
                    )}
                    <div className="flex items-center justify-between gap-8">
                        {/* LEFT: Badges */}
                        <div className="flex-1 space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${getBadgeColor('status', task.status)}`}>
                                    {task.status}
                                </span>
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${getBadgeColor('priority', task.priority)}`}>
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    {task.priority}
                                </span>
                                {task.category && (
                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${getBadgeColor('status', task.status)}`}>
                                        {task.category}
                                    </span>
                                )}
                            </div>

                            {task.tags?.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {task.tags.map((tag, i) => (
                                        <motion.span
                                            key={i}
                                            initial={{ scale: 0.8, opacity: 0 }}
                                            animate={{ scale: 1, opacity: 1 }}
                                            transition={{ delay: i * 0.05 }}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-blue-900/50 text-blue-300 border border-blue-800/50"
                                        >
                                            <Tag className="w-3 h-3" />
                                            {tag}
                                        </motion.span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* RIGHT: Unified Ring — Date + Weekday Only */}
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.6, ease: "easeOut" }}
                            className="relative w-24 h-24"
                        >
                            {/* Background Ring */}
                            <svg className="w-24 h-24 transform -rotate-90">
                                <circle
                                    cx="48" cy="48" r="42"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    fill="none"
                                    className="text-gray-700"
                                />
                                {/* Animated Progress Ring */}
                                <motion.circle
                                    cx="48" cy="48" r="42"
                                    stroke="url(#gradient)"
                                    strokeWidth="4"
                                    fill="none"
                                    strokeDasharray={`${2 * Math.PI * 42}`}
                                    initial={{ strokeDashoffset: 2 * Math.PI * 42 }}
                                    animate={{ strokeDashoffset: 2 * Math.PI * 42 * (1 - getDueProgress()) }}
                                    transition={{ duration: 1.5, ease: "easeInOut" }}
                                    className="drop-shadow-lg"
                                />
                                <defs>
                                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor="#10b981" />
                                        <stop offset="50%" stopColor="#3b82f6" />
                                        <stop offset="100%" stopColor="#f97316" />
                                    </linearGradient>
                                </defs>
                            </svg>

                            {/* Center: Date + Weekday */}
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                                <div className="text-sm font-bold text-white">
                                    {new Date(task.createdAt).getDate()}
                                </div>
                                <div className="text-[9px] text-gray-400">
                                    {new Date(task.createdAt).toLocaleDateString('en', { weekday: 'short' })}
                                </div>
                                <div className="w-8 h-px bg-gradient-to-r from-transparent via-gray-500 to-transparent my-1" />
                                <div className={`text-sm font-bold ${new Date(task.dueDate) < new Date() ? 'text-red-400' :
                                    getDueProgress() > 0.7 ? 'text-orange-400' : 'text-emerald-400'
                                    }`}>
                                    {new Date(task.dueDate).getDate()}
                                </div>
                                <div className="text-[9px] font-medium text-gray-400">
                                    {new Date(task.dueDate).toLocaleDateString('en', { weekday: 'short' })}
                                </div>
                            </div>

                            {/* Overdue Pulse */}
                            {!(task.status === "Done") && new Date(task.dueDate) < new Date() && (
                                <motion.div
                                    className="absolute inset-0 rounded-full border-4 border-red-500/50"
                                    animate={{ scale: [1, 1.3], opacity: [0.6, 0] }}
                                    transition={{ duration: 1.5, repeat: Infinity }}
                                />
                            )}
                        </motion.div>
                    </div>

                    <section className=" rounded-lg p-2">
                        <h3 className="text-sm font-semibold text-white mb-2">Description / Prompt</h3>
                        <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">
                            {task.description || 'No description provided.'}
                        </p>
                    </section>

                    <section className=" rounded-lg border border-gray-700">
                        <button
                            onClick={() => setIsSubtasksOpen(!isSubtasksOpen)}
                            className="w-full p-4 flex items-center justify-between text-left hover:bg-gray-700/50 transition rounded-t-lg"
                        >
                            <div className="flex items-center gap-3">
                                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                                    <CheckSquare className="w-4 h-4 text-blue-500" />
                                    AI-Generated Sub-tasks
                                </h3>
                                {(subtasks.length === 0 && !isGenerating) && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleGenerateSubtasks();
                                        }}
                                        disabled={isGenerating}
                                        className="px-2 py-1 text-[10px] font-medium bg-blue-600 hover:bg-blue-500 text-white rounded shadow-sm flex items-center gap-1 transition-colors"
                                    >
                                        <Zap className="w-3 h-3" />
                                        Generate
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                {isGenerating ? (
                                    <span className="text-xs font-medium text-blue-400 flex items-center gap-1 animate-pulse">
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                        AI is thinking...
                                    </span>
                                ) : isUpdatingSubtask && (
                                    <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                                )}
                                {isSubtasksOpen ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                            </div>
                        </button>

                        <AnimatePresence>
                            {isSubtasksOpen && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.3 }}
                                    className="overflow-hidden"
                                >
                                    <div className="p-4 pt-0">
                                        {(isLoading || isGenerating) ? (
                                            <div className="flex flex-col items-center p-6 bg-blue-900/20 text-blue-400 rounded-lg animate-pulse">
                                                <Zap className="w-6 h-6 animate-pulse mb-3" />
                                                <p className="text-sm font-medium">AI is thinking...</p>
                                                <p className="text-xs opacity-75">Breaking down your task</p>
                                            </div>
                                        ) : subtasks.length > 0 ? (
                                            <ul className="space-y-2.5">
                                                {subtasks.map((subtask) => (
                                                    <motion.li
                                                        key={subtask.id}
                                                        initial={{ x: -20, opacity: 0 }}
                                                        animate={{ x: 0, opacity: 1 }}
                                                        className="flex items-start p-2.5 rounded-lg hover:bg-gray-700/50 transition"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={subtask.completed}
                                                            onChange={() => handleSubtaskToggle(subtask.id, subtask.completed)}
                                                            className="mt-1 mr-3 w-4 h-4 text-blue-600 rounded"
                                                            disabled={isUpdatingSubtask}
                                                        />
                                                        <span className={`text-sm ${subtask.completed ? 'line-through text-gray-500' : 'text-gray-300'}`}>
                                                            {subtask.description}
                                                        </span>
                                                    </motion.li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <div className="p-4 bg-yellow-900/20 rounded-lg text-sm text-yellow-400 text-center">
                                                No sub-tasks yet.
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </section>
                </div>
            </div>

            <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title={`Edit: ${task.title}`} size="lg">
                <Suspense fallback={<div className="p-6 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto" /> Loading...</div>}>
                    {(projectId && isProjectTask) ?
                        <LazyEditTaskForm task={task} isProjectTask={true} projectId={projectId} onClose={() => setIsEditModalOpen(false)} />
                        : <LazyEditTaskForm task={task} onClose={() => setIsEditModalOpen(false)} />}
                </Suspense>
            </Modal>
        </>
    );
};

export default TaskDetails;
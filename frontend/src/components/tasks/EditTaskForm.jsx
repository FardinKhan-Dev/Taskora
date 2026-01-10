import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Zap, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { useUpdateTaskMutation } from '../../features/tasks/tasksApi';
import { updateTaskSchema } from '../../utils/schemas/taskSchema';
import { useGetProjectMembersQuery } from '../../features/projects/projectsApi';

const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const EditTaskForm = ({ task, onClose, isProjectTask = false, projectId = null }) => {
    const [updateTask, { isLoading, isError, error }] = useUpdateTaskMutation();
    const { data: projectMembers, isLoading: isLoadingProjectMember } = useGetProjectMembersQuery(projectId, {
        skip: !projectId, // Skip the query if projectId is null
    });
    const [selectedMemberId, setSelectedMemberId] = useState()

    const availableMembers = projectMembers?.data?.members || [];


    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        resolver: zodResolver(updateTaskSchema),
        defaultValues: {
            title: task.title || '',
            description: task.description || '',
            status: task.status || 'To Do',
            priority: task.priority || 'Medium',
            category: task.category || '',
            dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
            assignedTo: task.assignedTo ? task.assignedTo._id : '',
            tags: task.tags ? task.tags.join(', ') : '',
        },
    });


    // Watch field values for character count
    const titleValue = watch('title', '');
    const descriptionValue = watch('description', '');
    const categoryValue = watch('category', '');
    const tagsValue = watch('tags');

    const onSubmit = async (data) => {
        const formattedData = {
            ...data,
            tags: Array.isArray(data.tags) ? data.tags : [],
            assignedTo: data.assignedTo === '' ? null : data.assignedTo,
            project: projectId || null,
        };



        try {
            await updateTask({ id: task.id, ...formattedData }).unwrap();
            console.log("Task updated successfully.");
            toast.success(`Task "${data.title}" updated successfully!`);
            onClose();
        } catch (err) {
            console.error("Failed to update task:", err);
            toast.error(err?.data?.message || 'Failed to update task');
        }
    };

    return (
        <div className="w-full max-w-[900px] mx-auto bg-[#1a1a1a] rounded-2xl overflow-hidden">
            {/* Header Section */}
            <div className="px-6 pt-5 pb-4 border-b border-gray-800">
                <h4 className="text-xl font-medium text-white mb-1">
                    {isProjectTask ? 'Edit Project Task' : 'Edit Task'}
                </h4>
                <p className="text-sm text-gray-400">
                    Update task details and information.
                </p>
            </div>

            {/* Form Body */}
            <motion.form
                onSubmit={handleSubmit(onSubmit)}
                className="px-6 py-5"
                initial="hidden"
                animate="visible"
                variants={{
                    visible: {
                        transition: {
                            staggerChildren: 0.06,
                        },
                    },
                }}
            >
                <div className="space-y-4">
                    {/* Task Title - Full Width */}
                    <motion.div variants={itemVariants}>
                        <label className="block text-sm text-gray-300 mb-1.5">
                            Task Title <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="E.g., Finalize Q4 Budget Report"
                                maxLength={250}
                                {...register("title", {
                                    required: "Task title is required.",
                                    maxLength: { value: 250, message: "Title cannot exceed 250 characters." }
                                })}
                                className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-transparent focus:border-blue-500 focus:outline-none placeholder:text-gray-500 pr-10 text-sm"
                            />
                            {titleValue && (
                                <button
                                    type="button"
                                    onClick={() => setValue('title', '')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300 bg-gray-600 rounded-full p-1"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                        {errors.title && (
                            <p className="text-xs text-red-500 mt-1">{errors.title.message}</p>
                        )}
                    </motion.div>

                    {/* Three Column Row: Status, Priority, Category */}
                    <div className="grid grid-cols-3 gap-3">
                        <motion.div variants={itemVariants}>
                            <label className="block text-sm text-gray-300 mb-1.5">
                                Status
                            </label>
                            <select
                                {...register("status")}
                                className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-transparent focus:border-blue-500 focus:outline-none text-sm"
                            >
                                <option value="To Do">To Do</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Done">Done</option>
                                <option value="Review">Review</option>
                                <option value="Blocked">Blocked</option>
                            </select>
                        </motion.div>

                        <motion.div variants={itemVariants}>
                            <label className="block text-sm text-gray-300 mb-1.5">
                                Priority
                            </label>
                            <select
                                {...register("priority")}
                                className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-transparent focus:border-blue-500 focus:outline-none text-sm"
                            >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Urgent">Urgent</option>
                            </select>
                        </motion.div>

                        <motion.div variants={itemVariants}>
                            <label className="block text-sm text-gray-300 mb-1.5">
                                Category
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="E.g., Development"
                                    {...register("category")}
                                    className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-transparent focus:border-blue-500 focus:outline-none placeholder:text-gray-500 pr-10 text-sm"
                                />
                                {categoryValue && (
                                    <button
                                        type="button"
                                        onClick={() => setValue('category', '')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300 bg-gray-600 rounded-full p-1"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    </div>

                    {/* Two Column Row: Due Date and Assign To */}
                    <div className={`grid ${isProjectTask ? 'grid-cols-2' : 'grid-cols-2'} gap-3`}>
                        <motion.div variants={itemVariants}>
                            <label className="block text-sm text-gray-300 mb-1.5">
                                Due Date <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="date"
                                {...register("dueDate", {
                                    required: "Due date is required.",
                                })}
                                className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-transparent focus:border-blue-500 focus:outline-none text-sm"
                            />
                            {errors.dueDate && (
                                <p className="text-xs text-red-500 mt-1">{errors.dueDate.message}</p>
                            )}
                        </motion.div>

                        {isProjectTask && (
                            <motion.div variants={itemVariants}>
                                <label className="block text-sm text-gray-300 mb-1.5">
                                    Assign To
                                </label>
                                <select
                                    value={selectedMemberId}
                                    {...register("assignedTo")}
                                    onChange={(e) => setSelectedMemberId(e.target.value)}
                                    className="w-full px-3 py-2.5 dark:bg-[#2a2a2a] text-black rounded-lg focus:border-blue-500 focus:outline-none placeholder:text-gray-500 text-sm appearance-non  border border-gray-300 dark:border-gray-600 font-medium dark:text-gray-200 focus:ring-2 focus:ring-indigo-500/30 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 shadow-sm min-w-[180px]"
                                >
                                    <option value="">Select Member</option>
                                    {availableMembers.map(member => (
                                        <option key={member.user._id} value={member.user._id}>
                                            {member.user.name}
                                        </option>
                                    ))}
                                </select>
                            </motion.div>
                        )}

                        {!isProjectTask && (
                            <motion.div variants={itemVariants}>
                                <label className="block text-sm text-gray-300 mb-1.5">
                                    Tags
                                </label>
                                <input
                                    type="text"
                                    placeholder="urgent, backend, client-request"
                                    {...register("tags")}
                                    className={`w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border focus:border-blue-500 focus:outline-none placeholder:text-gray-500 text-sm`}
                                />
                            </motion.div>
                        )}

                    </div>

                    {/* Tags for Project Tasks - Full Width */}
                    {isProjectTask && (
                        <motion.div variants={itemVariants}>
                            <label className="block text-sm text-gray-300 mb-1.5">
                                Tags
                            </label>
                            <input
                                type="text"
                                placeholder="E.g., urgent, backend, client-request (comma-separated)"
                                {...register("tags")}
                                className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-transparent focus:border-blue-500 focus:outline-none placeholder:text-gray-500 text-sm"
                            />
                            {tagsValue && (
                                <button
                                    type="button"
                                    onClick={() => setValue('tags', '')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300 bg-gray-600 rounded-full p-1"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                            <p className="text-xs text-gray-500 mt-1">Separate tags with commas</p>
                        </motion.div>
                    )}

                    {/* Description Field - Full Width */}
                    <motion.div variants={itemVariants}>
                        <label className="block text-sm text-gray-300 mb-1.5">
                            Task Description
                        </label>
                        <div className="relative">
                            <textarea
                                placeholder="Describe what needs to be done..."
                                maxLength={1000}
                                rows={3}
                                {...register("description", {
                                    maxLength: { value: 1000, message: "Description cannot exceed 1000 characters." }
                                })}
                                className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-transparent focus:border-blue-500 focus:outline-none placeholder:text-gray-500 resize-none text-sm"
                            />
                        </div>
                        {errors.description && (
                            <p className="text-xs text-red-500 mt-1">{errors.description.message}</p>
                        )}
                    </motion.div>
                </div>

                {/* Error Messages */}
                {isError && (
                    <div className="mt-3">
                        <p className="text-sm text-red-500">
                            Server Error: {error?.data?.message || 'Could not update task.'}
                        </p>
                    </div>
                )}

                {/* Divider */}
                <div className="h-px bg-gray-800 my-4" />

                {/* Bottom Section with Character Count and Buttons */}
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    <p className="text-xs text-gray-500">
                        Title: <span className="text-gray-400">{titleValue.length}/250</span> • Description: <span className="text-gray-400">{descriptionValue.length}/1000</span>
                    </p>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isLoading}
                            className="px-5 py-2 text-sm font-medium text-white bg-transparent border border-gray-600 rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                        >
                            {isLoading ? (
                                <>Saving...</>
                            ) : (
                                <>
                                    <Zap className="w-4 h-4" />
                                    Save Changes
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </motion.form>
        </div>
    );
};

export default EditTaskForm;
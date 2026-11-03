import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Zap, X } from 'lucide-react';
import { motion, type Variants } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { useCreateTaskMutation } from '../../features/tasks/tasksApi';
import { useGetProjectMembersQuery } from '../../features/projects/projectsApi';
import { createTaskSchema, type CreateTaskFormValues } from '../../utils/schemas/taskSchema';

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

export interface CreateTaskFormProps {
  onClose: () => void;
  isProjectTask?: boolean;
  projectId?: string | null;
}

const CreateTaskForm: React.FC<CreateTaskFormProps> = ({
  onClose,
  isProjectTask = false,
  projectId = null,
}) => {
  const [createTask, { isLoading: isCreating, isError, error }] = useCreateTaskMutation();
  const { data: projectMembers } = useGetProjectMembersQuery(projectId || '', {
    skip: !projectId,
  });
  const [selectedMemberId, setSelectedMemberId] = useState('');

  const availableMembers = projectMembers?.data?.members || [];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateTaskFormValues>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: '',
      description: '',
      status: 'To Do',
      priority: 'Medium',
      category: '',
      dueDate: '',
      assignedTo: '',
      tags: [],
    },
  });

  const titleValue = watch('title') || '';
  const descriptionValue = watch('description') || '';
  const categoryValue = watch('category') || '';

  const onSubmit = async (data: CreateTaskFormValues) => {
    const rawTags = data.tags;
    const formattedTags: string[] = Array.isArray(rawTags)
      ? rawTags
      : typeof rawTags === 'string'
        ? rawTags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

    const formattedData: any = {
      ...data,
      tags: formattedTags,
      assignedTo: data.assignedTo === '' ? null : data.assignedTo,
    };

    try {
      await createTask({ projectId: projectId || undefined, data: formattedData }).unwrap();
      toast.success(`Task "${data.title}" created and sent for AI analysis!`);
      onClose();
    } catch (err: any) {
      console.error('Failed in task creation:', err);
      toast.error(err?.data?.message || 'Failed to create task');
    }
  };

  return (
    <div className="w-full max-w-[900px] mx-auto bg-[#1a1a1a] rounded-2xl overflow-hidden">
      {/* Header Section */}
      <div className="px-6 pt-5 pb-4 border-b border-gray-800">
        <h4 className="text-xl font-medium text-white mb-1">
          {isProjectTask ? 'Create Project Task' : 'Create New Task'}
        </h4>
        <p className="text-sm text-gray-400">
          Define your task and let AI generate intelligent subtasks for you.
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
          {/* Task Title */}
          <motion.div variants={itemVariants}>
            <label className="block text-sm text-gray-300 mb-1.5">
              Task Title <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="E.g., Finalize Q4 Budget Report"
                maxLength={250}
                {...register('title')}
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
            {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title.message}</p>}
          </motion.div>

          {/* Three Column Row: Status, Priority, Category */}
          <div className="grid grid-cols-3 gap-3">
            <motion.div variants={itemVariants}>
              <label className="block text-sm text-gray-300 mb-1.5">Status</label>
              <select
                {...register('status')}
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
              <label className="block text-sm text-gray-300 mb-1.5">Priority</label>
              <select
                {...register('priority')}
                className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-transparent focus:border-blue-500 focus:outline-none text-sm"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </motion.div>

            <motion.div variants={itemVariants}>
              <label className="block text-sm text-gray-300 mb-1.5">Category</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="E.g., Development"
                  {...register('category')}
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

          {/* Two Column Row: Due Date and Assign To (conditional) */}
          <div className="grid grid-cols-2 gap-3">
            <motion.div variants={itemVariants}>
              <label className="block text-sm text-gray-300 mb-1.5">
                Due Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                {...register('dueDate')}
                className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-transparent focus:border-blue-500 focus:outline-none text-sm"
              />
              {errors.dueDate && (
                <p className="text-xs text-red-500 mt-1">{errors.dueDate.message}</p>
              )}
            </motion.div>

            {isProjectTask ? (
              <motion.div variants={itemVariants}>
                <label className="block text-sm text-gray-300 mb-1.5">Assign To</label>
                <select
                  value={selectedMemberId}
                  {...register('assignedTo')}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-gray-600 focus:border-blue-500 focus:outline-none text-sm"
                >
                  <option value="">Select Member</option>
                  {availableMembers.map((member: any) => (
                    <option key={member.user._id} value={member.user._id}>
                      {member.user.name}
                    </option>
                  ))}
                </select>
              </motion.div>
            ) : (
              <motion.div variants={itemVariants}>
                <label className="block text-sm text-gray-300 mb-1.5">Tags</label>
                <input
                  type="text"
                  placeholder="urgent, backend, client-request"
                  {...register('tags')}
                  className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-transparent focus:border-blue-500 focus:outline-none placeholder:text-gray-500 text-sm"
                />
              </motion.div>
            )}
          </div>

          {/* Tags for Project Tasks */}
          {isProjectTask && (
            <motion.div variants={itemVariants}>
              <label className="block text-sm text-gray-300 mb-1.5">Tags</label>
              <input
                type="text"
                placeholder="E.g., urgent, backend, client-request (comma-separated)"
                {...register('tags')}
                className="w-full px-3 py-2.5 bg-[#2a2a2a] text-white rounded-lg border border-transparent focus:border-blue-500 focus:outline-none placeholder:text-gray-500 text-sm"
              />
              <p className="text-xs text-gray-500 mt-1">Separate tags with commas</p>
            </motion.div>
          )}

          {/* Description Field */}
          <motion.div variants={itemVariants}>
            <label className="block text-sm text-gray-300 mb-1.5">
              Task Description <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <textarea
                placeholder="Describe what needs to be done..."
                maxLength={1000}
                rows={3}
                {...register('description')}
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
          <div className="mt-3 space-y-1">
            <p className="text-sm text-red-500">
              Server Error: {(error as any)?.data?.message || 'Could not save task.'}
            </p>
          </div>
        )}

        {/* Divider */}
        <div className="h-px bg-gray-800 my-4" />

        {/* Bottom Section */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <p className="text-xs text-gray-500">
            Title: <span className="text-gray-400">{titleValue.length}/250</span> • Description:{' '}
            <span className="text-gray-400">{descriptionValue.length}/1000</span>
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isCreating}
              className="px-5 py-2 text-sm font-medium text-white bg-transparent border border-gray-600 rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isCreating}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {isCreating ? (
                'Creating...'
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  Create & Generate
                </>
              )}
            </button>
          </div>
        </div>
      </motion.form>
    </div>
  );
};

export default CreateTaskForm;

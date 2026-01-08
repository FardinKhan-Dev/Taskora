import React from 'react';
import { useForm } from 'react-hook-form';
import { Briefcase, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { useCreateProjectMutation } from '../../features/projects/projectsApi';
import { createProjectSchema } from '../../../../backend/src/utils/schemas/projectSchema';

const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const CreateProjectForm = ({ onClose }) => {
    const [createProject, { isLoading, isError, error }] = useCreateProjectMutation();
    
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        defaultValues: {
            name: '',
            description: '',
        },
        resolver: zodResolver(createProjectSchema)
    });

    const nameValue = watch('name', '');
    const descriptionValue = watch('description', '');

    const onSubmit = async (data) => {
        try {
            await createProject(data).unwrap();
            toast.success(`Project "${data.name}" created successfully!`);
            onClose();
        } catch (err) {
            console.error("Failed to create project:", err);
            const message = err?.data?.message || "Failed to create project.";
            toast.error(message);
        }
    };

    return (
        <div className="w-full max-w-[700px] mx-auto bg-[#F9FAFB] dark:bg-[#181A23] rounded-2xl overflow-hidden">
            {/* Header Section */}
            <div className="px-6 pt-5 pb-4 border-b border-gray-200 dark:border-gray-700">
                <h4 className="text-xl font-medium text-gray-900 dark:text-white mb-1">
                    Create New Project
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    Define your project and start collaborating with your team.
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
                    {/* Project Name */}
                    <motion.div variants={itemVariants}>
                        <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1.5">
                            Project Name <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="E.g., Q4 Marketing Campaign"
                                maxLength={100}
                                {...register("name", {
                                    required: "Project name is required.",
                                    maxLength: { value: 100, message: "Name cannot exceed 100 characters." }
                                })}
                                className="w-full px-3 py-2.5 bg-white dark:bg-[#22232D] text-gray-900 dark:text-white rounded-lg border border-gray-300 dark:border-transparent focus:border-blue-500 focus:outline-none placeholder:text-gray-400 pr-10 text-sm"
                            />
                            {nameValue && (
                                <button
                                    type="button"
                                    onClick={() => setValue('name', '')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-full p-1"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                        {errors.name && (
                            <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>
                        )}
                    </motion.div>

                    {/* Description Field */}
                    <motion.div variants={itemVariants}>
                        <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1.5">
                            Project Goal/Description <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <textarea
                                placeholder="Briefly describe the overall goal of this project..."
                                maxLength={500}
                                rows={4}
                                {...register("description", {
                                    required: "Description is required.",
                                    maxLength: { value: 500, message: "Description cannot exceed 500 characters." }
                                })}
                                className="w-full px-3 py-2.5 bg-white dark:bg-[#22232D] text-gray-900 dark:text-white rounded-lg border border-gray-300 dark:border-transparent focus:border-blue-500 focus:outline-none placeholder:text-gray-400 resize-none text-sm"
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
                            Server Error: {error?.data?.message || 'Could not create project.'}
                        </p>
                    </div>
                )}

                {/* Divider */}
                <div className="h-px bg-gray-200 dark:bg-gray-700 my-4" />

                {/* Bottom Section */}
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        Name: <span className="text-gray-400 dark:text-gray-500">{nameValue.length}/100</span> • 
                        Description: <span className="text-gray-400 dark:text-gray-500">{descriptionValue.length}/500</span>
                    </p>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isLoading}
                            className="px-5 py-2 text-sm font-medium text-gray-700 dark:text-white bg-transparent border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="px-5 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                        >
                            {isLoading ? (
                                <>Creating...</>
                            ) : (
                                <>
                                    <Briefcase className="w-4 h-4" />
                                    Create Project
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </motion.form>
        </div>
    );
};

export default CreateProjectForm;

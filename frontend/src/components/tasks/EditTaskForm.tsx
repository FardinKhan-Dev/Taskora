import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { X, Zap } from "lucide-react";
import {
  FormModalFooter,
  FormModalHeader,
  MODAL_CARD_CLASS,
  MODAL_INPUT_CLASS,
  MODAL_LABEL_CLASS,
} from "@/components/common/FormModalShell";
import { useGetProjectMembersQuery } from "@/features/projects/projectsApi";
import { useUpdateTaskMutation } from "@/features/tasks/tasksApi";
import {
  updateTaskSchema,
  type UpdateTaskFormValues,
} from "@/utils/schemas/taskSchema";

export interface EditTaskFormProps {
  task: {
    _id?: string;
    id?: string;
    title?: string;
    description?: string;
    status?: string;
    priority?: string;
    category?: string;
    dueDate?: string;
    assignedTo?: string | { _id?: string } | null;
    project?: string | { _id?: string } | null;
    tags?: string[];
  };
  onClose: () => void;
  isProjectTask?: boolean;
  projectId?: string | null;
}

const getEntityId = (
  value: string | { _id?: string } | null | undefined,
): string => {
  if (!value) return "";
  return typeof value === "string" ? value : value._id || "";
};

const EditTaskForm: React.FC<EditTaskFormProps> = ({
  task,
  onClose,
  isProjectTask = false,
  projectId = null,
}) => {
  const [updateTask, { isLoading, isError, error }] = useUpdateTaskMutation();
  const resolvedProjectId = projectId || getEntityId(task.project) || null;
  const { data: projectMembers } = useGetProjectMembersQuery(
    resolvedProjectId || "",
    {
      skip: !resolvedProjectId || !isProjectTask,
    },
  );
  const initialAssigneeId = getEntityId(task.assignedTo);
  const [selectedMemberId, setSelectedMemberId] = useState(initialAssigneeId);

  const availableMembers = projectMembers?.data?.members || [];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UpdateTaskFormValues>({
    resolver: zodResolver(updateTaskSchema),
    defaultValues: {
      title: task.title || "",
      description: task.description || "",
      status: (task.status as UpdateTaskFormValues["status"]) || "To Do",
      priority:
        (task.priority as UpdateTaskFormValues["priority"]) || "Medium",
      category: task.category || "",
      dueDate: task.dueDate ? task.dueDate.split("T")[0] : "",
      assignedTo: initialAssigneeId,
      tags: task.tags || [],
    },
  });

  const titleValue = watch("title") || "";
  const descriptionValue = watch("description") || "";
  const categoryValue = watch("category") || "";

  const onSubmit = async (data: UpdateTaskFormValues) => {
    const rawTags = data.tags;
    const formattedTags: string[] = Array.isArray(rawTags)
      ? rawTags
      : typeof rawTags === "string"
        ? rawTags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

    const taskId = task._id || task.id || "";
    const formattedData = {
      ...data,
      tags: formattedTags,
      assignedTo: data.assignedTo === "" ? null : data.assignedTo,
      ...(resolvedProjectId ? { project: resolvedProjectId } : {}),
    };

    try {
      await updateTask({
        id: taskId,
        ...formattedData,
      }).unwrap();
      toast.success(`Task "${data.title}" updated successfully!`);
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to update task";
      toast.error(msg);
    }
  };

  return (
    <div className={`${MODAL_CARD_CLASS} max-w-[780px]`}>
      <FormModalHeader
        title={isProjectTask ? "Edit Project Task" : "Edit Task"}
        subtitle="Update task details, status, priority, and due date."
        onClose={onClose}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="px-5 py-5 sm:px-6">
        <div className="space-y-4">
          {/* Task Title */}
          <div>
            <label className={MODAL_LABEL_CLASS}>
              Task Title <span className="text-error-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="E.g., Finalize Q4 Budget Report"
                maxLength={250}
                {...register("title")}
                className={`${MODAL_INPUT_CLASS} pr-10`}
              />
              {titleValue && (
                <button
                  type="button"
                  onClick={() => setValue("title", "")}
                  aria-label="Clear title"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full bg-gray-200 p-1 text-gray-500 transition hover:bg-gray-300 hover:text-gray-700 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
            {errors.title && (
              <p className="mt-1 text-theme-xs text-error-600 dark:text-error-500">
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Status, Priority, Category */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={MODAL_LABEL_CLASS}>Status</label>
              <select {...register("status")} className={MODAL_INPUT_CLASS}>
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Review">Review</option>
                <option value="Done">Done</option>
                <option value="Blocked">Blocked</option>
              </select>
            </div>

            <div>
              <label className={MODAL_LABEL_CLASS}>Priority</label>
              <select {...register("priority")} className={MODAL_INPUT_CLASS}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className={MODAL_LABEL_CLASS}>Category</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="E.g., Development"
                  {...register("category")}
                  className={`${MODAL_INPUT_CLASS} pr-10`}
                />
                {categoryValue && (
                  <button
                    type="button"
                    onClick={() => setValue("category", "")}
                    aria-label="Clear category"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full bg-gray-200 p-1 text-gray-500 transition hover:bg-gray-300 hover:text-gray-700 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Due Date & Assigned To / Tags */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={MODAL_LABEL_CLASS}>Due Date</label>
              <input
                type="date"
                {...register("dueDate")}
                className={MODAL_INPUT_CLASS}
              />
              {errors.dueDate && (
                <p className="mt-1 text-theme-xs text-error-600 dark:text-error-500">
                  {errors.dueDate.message}
                </p>
              )}
            </div>

            {isProjectTask ? (
              <div>
                <label className={MODAL_LABEL_CLASS}>Assign To</label>
                <select
                  value={selectedMemberId}
                  {...register("assignedTo")}
                  onChange={(e) => {
                    setSelectedMemberId(e.target.value);
                    setValue("assignedTo", e.target.value);
                  }}
                  className={MODAL_INPUT_CLASS}
                >
                  <option value="">Select Member</option>
                  {availableMembers.map((member) => (
                    <option key={member.user._id} value={member.user._id}>
                      {member.user.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className={MODAL_LABEL_CLASS}>Tags</label>
                <input
                  type="text"
                  placeholder="urgent, backend, client-request"
                  {...register("tags")}
                  className={MODAL_INPUT_CLASS}
                />
              </div>
            )}
          </div>

          {isProjectTask && (
            <div>
              <label className={MODAL_LABEL_CLASS}>Tags</label>
              <input
                type="text"
                placeholder="urgent, backend, client-request"
                {...register("tags")}
                className={MODAL_INPUT_CLASS}
              />
            </div>
          )}

          {/* Description */}
          <div>
            <label className={MODAL_LABEL_CLASS}>Task Description</label>
            <textarea
              placeholder="Describe what needs to be done..."
              maxLength={1000}
              rows={3}
              {...register("description")}
              className={`${MODAL_INPUT_CLASS} resize-none`}
            />
            {errors.description && (
              <p className="mt-1 text-theme-xs text-error-600 dark:text-error-500">
                {errors.description.message}
              </p>
            )}
          </div>
        </div>

        {isError && (
          <p className="mt-3 text-theme-sm text-error-600 dark:text-error-500">
            Server Error:{" "}
            {(error as { data?: { message?: string } })?.data?.message ||
              "Could not update task."}
          </p>
        )}

        <FormModalFooter
          metaText={`Title: ${titleValue.length}/250 | Description: ${descriptionValue.length}/1000`}
          onClose={onClose}
          isSubmitting={isLoading}
          submitLabel="Save Changes"
          submittingLabel="Saving..."
          submitIcon={<Zap className="size-4" />}
        />
      </form>
    </div>
  );
};

export default EditTaskForm;

import React from "react";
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
import { useUpdateProjectMutation } from "@/features/projects/projectsApi";
import {
  updateProjectSchema,
  type UpdateProjectInput,
} from "@/utils/schemas/projectSchema";

export interface EditProjectFormProps {
  project: {
    _id: string;
    name?: string;
    description?: string;
  };
  onClose: () => void;
}

const EditProjectForm: React.FC<EditProjectFormProps> = ({
  project,
  onClose,
}) => {
  const [updateProject, { isLoading, isError, error }] =
    useUpdateProjectMutation();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UpdateProjectInput>({
    defaultValues: {
      name: project?.name || "",
      description: project?.description || "",
    },
    resolver: zodResolver(updateProjectSchema),
  });

  const nameValue = watch("name") || "";
  const descriptionValue = watch("description") || "";

  const onSubmit = async (data: UpdateProjectInput) => {
    try {
      await updateProject({ id: project._id, ...data }).unwrap();
      toast.success(`Project "${data.name}" updated successfully.`);
      onClose();
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to save project changes.";
      toast.error(message);
    }
  };

  return (
    <div className={`${MODAL_CARD_CLASS} max-w-[680px]`}>
      <FormModalHeader
        title="Edit Project"
        subtitle="Update project details and keep your information current."
        onClose={onClose}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="px-5 py-5 sm:px-6">
        <div className="space-y-4">
          {/* Project Name */}
          <div>
            <label className={MODAL_LABEL_CLASS}>
              Project Name <span className="text-error-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="E.g., Q4 Marketing Campaign"
                maxLength={100}
                {...register("name")}
                className={`${MODAL_INPUT_CLASS} pr-10`}
              />
              {nameValue && (
                <button
                  type="button"
                  onClick={() => setValue("name", "")}
                  aria-label="Clear project name"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full bg-gray-200 p-1 text-gray-500 transition hover:bg-gray-300 hover:text-gray-700 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
            {errors.name && (
              <p className="mt-1 text-theme-xs text-error-600 dark:text-error-500">
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className={MODAL_LABEL_CLASS}>
              Project Goal / Description
            </label>
            <textarea
              placeholder="Briefly describe the overall goal of this project..."
              maxLength={500}
              rows={4}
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
              "Could not update project."}
          </p>
        )}

        <FormModalFooter
          metaText={`Name: ${nameValue.length}/100 | Description: ${descriptionValue.length}/500`}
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

export default EditProjectForm;

import React from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Loader2, UserPlus } from "lucide-react";
import {
  MODAL_INPUT_CLASS,
  MODAL_LABEL_CLASS,
} from "@/components/common/FormModalShell";
import { useAddMemberMutation } from "@/features/projects/projectsApi";

export interface AddMemberFormProps {
  projectId: string;
  onClose: () => void;
}

interface FormValues {
  email: string;
  role: "Admin" | "Member" | "Viewer";
}

const AddMemberForm: React.FC<AddMemberFormProps> = ({ projectId, onClose }) => {
  const [addMember, { isLoading }] = useAddMemberMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      email: "",
      role: "Member",
    },
  });

  const onSubmit = async (data: FormValues) => {
    try {
      await addMember({ projectId, ...data }).unwrap();
      toast.success(`User with email "${data.email}" added as a ${data.role}.`);
      onClose();
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to add member. Check the email address or project permissions.";
      toast.error(message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className={MODAL_LABEL_CLASS}>
          User Email Address <span className="text-error-500">*</span>
        </label>
        <input
          type="email"
          placeholder="user@example.com"
          {...register("email", {
            required: "Email is required.",
            pattern: {
              value: /^\S+@\S+$/i,
              message: "Invalid email address format.",
            },
          })}
          className={MODAL_INPUT_CLASS}
        />
        {errors.email && (
          <p className="mt-1 text-theme-xs text-error-600 dark:text-error-500">
            {errors.email.message}
          </p>
        )}
      </div>

      <div>
        <label className={MODAL_LABEL_CLASS}>Assign Role</label>
        <select {...register("role")} className={MODAL_INPUT_CLASS}>
          <option value="Admin">Admin</option>
          <option value="Member">Member</option>
          <option value="Viewer">Viewer</option>
        </select>
      </div>

      <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2 text-theme-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 sm:w-auto dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white/5"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 py-2 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 disabled:opacity-50 sm:w-auto"
        >
          {isLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <UserPlus className="size-4" />
          )}
          {isLoading ? "Adding..." : "Add Member"}
        </button>
      </div>
    </form>
  );
};

export default AddMemberForm;

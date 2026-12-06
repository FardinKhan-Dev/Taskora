import React, { useState } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Info, Eye, EyeOff, Loader2, CheckCircle } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthCard } from "@/components/ui/reusableComponents";
import { useResetPasswordMutation } from "@/features/auth/authApi";
import { resetForgotPasswordSchema } from "@/utils/schemas/authSchemas";
import { useAuth } from "@/hooks/useAuth";
import PageMeta from "@/components/common/PageMeta";
import {
  MODAL_INPUT_CLASS,
  MODAL_LABEL_CLASS,
} from "@/components/common/FormModalShell";

const ResetPasswordPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<any>({ resolver: zodResolver(resetForgotPasswordSchema) });
  const password = watch("newPassword", "");
  const [resetPassword, { isLoading, error }] = useResetPasswordMutation();
  const [passwordReset, setPasswordReset] = useState(false);

  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!token) {
    return <Navigate to="/forgotPassword" replace />;
  }

  const onSubmit = async (data: any) => {
    try {
      await resetPassword({
        token,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      }).unwrap();
      setPasswordReset(true);
    } catch (err) {
      console.error("Password Reset Failed:", err);
    }
  };

  const resetError = (error as any)?.data?.message || null;

  if (passwordReset) {
    return (
      <>
        <PageMeta
          title="Password Reset Success | Taskora"
          description="Your password has been reset"
        />
        <AuthCard
          title="Password Updated!"
          subtitle="Your password has been changed successfully. You can now sign in with your new credentials."
          footer={
            <Link
              to="/login"
              className="font-semibold text-brand-500 hover:text-brand-600 hover:underline"
            >
              Proceed to Sign In
            </Link>
          }
        >
          <div className="flex items-center gap-3 rounded-xl border border-success-200 bg-success-50 p-4 text-theme-sm font-medium text-success-700 dark:border-success-500/20 dark:bg-success-500/10 dark:text-success-400">
            <CheckCircle className="size-5 shrink-0 text-success-500" />
            <span>Your password was successfully updated.</span>
          </div>
        </AuthCard>
      </>
    );
  }

  return (
    <>
      <PageMeta
        title="Reset Password | Taskora"
        description="Set your new password"
      />
      <AuthCard
        title="Set New Password"
        subtitle="Please enter and confirm your new password below."
        footer={
          <Link
            to="/login"
            className="font-semibold text-brand-500 hover:text-brand-600 hover:underline"
          >
            Back to Sign In
          </Link>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className={MODAL_LABEL_CLASS}>
              New Password <span className="text-error-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                {...register("newPassword", {
                  required: "New password is required.",
                  minLength: {
                    value: 8,
                    message: "Password must be at least 8 characters.",
                  },
                })}
                className={`${MODAL_INPUT_CLASS} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
            {errors.newPassword?.message && (
              <p className="mt-1 text-theme-xs text-error-600 dark:text-error-500">
                {String(errors.newPassword.message)}
              </p>
            )}
          </div>

          <div>
            <label className={MODAL_LABEL_CLASS}>
              Confirm New Password <span className="text-error-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Repeat your new password"
                {...register("confirmPassword", {
                  required: "Please confirm your new password.",
                  validate: (value) =>
                    value === password || "Passwords do not match.",
                })}
                className={`${MODAL_INPUT_CLASS} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
              >
                {showConfirmPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
            {errors.confirmPassword?.message && (
              <p className="mt-1 text-theme-xs text-error-600 dark:text-error-500">
                {String(errors.confirmPassword.message)}
              </p>
            )}
          </div>

          {resetError && (
            <div className="flex items-center gap-2 rounded-xl border border-error-200 bg-error-50 p-3 text-theme-xs text-error-600 dark:border-error-500/20 dark:bg-error-500/10 dark:text-error-400">
              <Info className="size-4 shrink-0" />
              <span>{resetError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Updating Password...
              </>
            ) : (
              "Reset Password"
            )}
          </button>
        </form>
      </AuthCard>
    </>
  );
};

export default ResetPasswordPage;

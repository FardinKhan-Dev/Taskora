import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Mail, Info, ArrowLeft, Loader2, CheckCircle } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthCard } from "@/components/ui/reusableComponents";
import { forgotPasswordSchema } from "@/utils/schemas/authSchemas";
import { useForgotPasswordMutation } from "@/features/auth/authApi";
import PageMeta from "@/components/common/PageMeta";
import {
  MODAL_INPUT_CLASS,
  MODAL_LABEL_CLASS,
} from "@/components/common/FormModalShell";

const ForgotPasswordPage: React.FC = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema) });
  const [forgotPassword, { isLoading, error }] = useForgotPasswordMutation();
  const [emailSent, setEmailSent] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");

  const onSubmit = async (data: any) => {
    setSubmittedEmail(data.email);
    try {
      await forgotPassword(data.email).unwrap();
      setEmailSent(true);
    } catch (err) {
      console.error("Forgot Password Request Failed:", err);
    }
  };

  const requestError = (error as any)?.data?.message || null;

  if (emailSent) {
    return (
      <>
        <PageMeta
          title="Email Sent | Taskora"
          description="Password reset email sent"
        />
        <AuthCard
          title="Email Sent!"
          subtitle="Please check your inbox (and spam folder) for a link to reset your password."
          footer={
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-1.5 font-semibold text-brand-500 hover:text-brand-600 hover:underline"
            >
              <ArrowLeft className="size-4" /> Back to Sign In
            </Link>
          }
        >
          <div className="flex items-center gap-3 rounded-xl border border-success-200 bg-success-50 p-4 text-theme-sm font-medium text-success-700 dark:border-success-500/20 dark:bg-success-500/10 dark:text-success-400">
            <CheckCircle className="size-5 shrink-0 text-success-500" />
            <span>
              Instructions sent to <strong>{submittedEmail}</strong>
            </span>
          </div>
        </AuthCard>
      </>
    );
  }

  return (
    <>
      <PageMeta
        title="Forgot Password | Taskora"
        description="Reset your password"
      />
      <AuthCard
        title="Forgot Password"
        subtitle="Enter your email address and we will send you a reset link."
        footer={
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-1.5 font-semibold text-brand-500 hover:text-brand-600 hover:underline"
          >
            <ArrowLeft className="size-4" /> Back to Sign In
          </Link>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className={MODAL_LABEL_CLASS}>
              Email Address <span className="text-error-500">*</span>
            </label>
            <div className="relative">
              <input
                type="email"
                placeholder="Enter your registered email"
                {...register("email", {
                  required: "Email is required to reset password.",
                  pattern: {
                    value: /^\S+@\S+$/i,
                    message: "Invalid email address.",
                  },
                })}
                className={`${MODAL_INPUT_CLASS} pr-10`}
              />
              <Mail className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            </div>
            {errors.email?.message && (
              <p className="mt-1 text-theme-xs text-error-600 dark:text-error-500">
                {String(errors.email.message)}
              </p>
            )}
          </div>

          {requestError && (
            <div className="flex items-center gap-2 rounded-xl border border-error-200 bg-error-50 p-3 text-theme-xs text-error-600 dark:border-error-500/20 dark:bg-error-500/10 dark:text-error-400">
              <Info className="size-4 shrink-0" />
              <span>{requestError}</span>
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
                Sending Reset Link...
              </>
            ) : (
              "Send Reset Link"
            )}
          </button>
        </form>
      </AuthCard>
    </>
  );
};

export default ForgotPasswordPage;

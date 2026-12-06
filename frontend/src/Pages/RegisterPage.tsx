import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthCard } from "@/components/ui/reusableComponents";
import { useRegisterMutation } from "@/features/auth/authApi";
import { useAuth } from "@/hooks/useAuth";
import { registerSchema } from "@/utils/schemas/authSchemas";
import { EmailVerificationStatus } from "@/components/user/EmailVerificationStatus";
import PageMeta from "@/components/common/PageMeta";
import {
  MODAL_INPUT_CLASS,
  MODAL_LABEL_CLASS,
} from "@/components/common/FormModalShell";

const RegisterPage: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<any>({
    resolver: zodResolver(registerSchema),
  });
  const password = watch("password", "");

  const { isAuthenticated, isVerified } = useAuth();
  const [registerUser, { isLoading, error }] = useRegisterMutation();

  if (registrationSuccess && !isVerified) {
    return <EmailVerificationStatus />;
  }

  if (isAuthenticated && isVerified) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (data: any) => {
    try {
      await registerUser({
        name: data.name,
        email: data.email,
        password: data.password,
      }).unwrap();
      setRegistrationSuccess(true);
    } catch (err) {
      console.error("Registration Failed:", err);
    }
  };

  const registerError = (error as any)?.data?.message || null;

  return (
    <>
      <PageMeta
        title="Create Account | Taskora"
        description="Create a new account"
      />
      <AuthCard
        title="Create Your Account"
        subtitle="Start organizing tasks and boosting team productivity with AI."
        footer={
          <p>
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-brand-500 transition hover:text-brand-600 hover:underline"
            >
              Sign In
            </Link>
          </p>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Name */}
          <div>
            <label className={MODAL_LABEL_CLASS}>
              Full Name <span className="text-error-500">*</span>
            </label>
            <input
              type="text"
              placeholder="E.g., Alex Johnson"
              {...register("name", { required: "Please enter your name." })}
              className={MODAL_INPUT_CLASS}
            />
            {errors.name?.message && (
              <p className="mt-1 text-theme-xs text-error-600 dark:text-error-500">
                {String(errors.name.message)}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className={MODAL_LABEL_CLASS}>
              Email Address <span className="text-error-500">*</span>
            </label>
            <input
              type="email"
              placeholder="user@example.com"
              {...register("email", {
                required: "Please enter your email.",
                pattern: {
                  value: /^\S+@\S+$/i,
                  message: "Invalid email address format.",
                },
              })}
              className={MODAL_INPUT_CLASS}
            />
            {errors.email?.message && (
              <p className="mt-1 text-theme-xs text-error-600 dark:text-error-500">
                {String(errors.email.message)}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <label className={MODAL_LABEL_CLASS}>
              Password <span className="text-error-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                {...register("password", {
                  required: "Please create a password.",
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
            {errors.password?.message && (
              <p className="mt-1 text-theme-xs text-error-600 dark:text-error-500">
                {String(errors.password.message)}
              </p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label className={MODAL_LABEL_CLASS}>
              Confirm Password <span className="text-error-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Repeat your password"
                {...register("confirmPassword", {
                  required: "Please confirm your password.",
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

          {registerError && (
            <div className="flex items-center gap-2 rounded-xl border border-error-200 bg-error-50 p-3 text-theme-xs text-error-600 dark:border-error-500/20 dark:bg-error-500/10 dark:text-error-400">
              <Info className="size-4 shrink-0" />
              <span>{registerError}</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Creating Account...
              </>
            ) : (
              "Sign Up"
            )}
          </button>
        </form>
      </AuthCard>
    </>
  );
};

export default RegisterPage;

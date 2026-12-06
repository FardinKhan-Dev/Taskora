import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Info, Eye, EyeOff, Loader2 } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FcGoogle } from "react-icons/fc";
import { AuthCard } from "@/components/ui/reusableComponents";
import { useLoginMutation } from "@/features/auth/authApi";
import { loginSchema } from "@/utils/schemas/authSchemas";
import { useAuth } from "@/hooks/useAuth";
import PageMeta from "@/components/common/PageMeta";
import {
  MODAL_INPUT_CLASS,
  MODAL_LABEL_CLASS,
} from "@/components/common/FormModalShell";

const LoginPage: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      remember: false,
    },
  });

  const { isAuthenticated, isVerified, user } = useAuth();
  const [login, { isLoading, error }] = useLoginMutation();

  if (isAuthenticated && isVerified) {
    const landing =
      (user?.settings as { defaultLandingPage?: string } | undefined)
        ?.defaultLandingPage || "/dashboard";
    return <Navigate to={landing} replace />;
  }

  const onSubmit = async (data: any) => {
    try {
      await login({
        email: data.email,
        password: data.password,
        remember: data.remember,
      }).unwrap();
    } catch (err) {
      console.error("Login Failed:", err);
    }
  };

  const handleSocialLogin = (provider: string) => {
    window.location.href = `${
      import.meta.env.VITE_API_URL
    }/api/v2/auth/${provider.toLowerCase()}`;
  };

  const loginError = (error as any)?.data?.message || null;

  return (
    <>
      <PageMeta
        title="Sign In | Taskora"
        description="Sign in to your account"
      />
      <AuthCard
        title="Sign In to Your Account"
        subtitle="Welcome back! Please enter your credentials to continue."
        footer={
          <p>
            Don't have an account?{" "}
            <Link
              to="/register"
              className="font-semibold text-brand-500 transition hover:text-brand-600 hover:underline"
            >
              Sign Up
            </Link>
          </p>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Email */}
          <div>
            <label className={MODAL_LABEL_CLASS}>
              Email Address <span className="text-error-500">*</span>
            </label>
            <input
              type="email"
              placeholder="user@example.com"
              {...register("email", { required: "Please enter your email." })}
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
                placeholder="••••••••"
                {...register("password", {
                  required: "Please enter your password.",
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

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                {...register("remember")}
                className="size-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800"
              />
              <span className="text-theme-xs text-gray-600 dark:text-gray-400">
                Remember me
              </span>
            </label>

            <Link
              to="/forgotPassword"
              className="text-theme-xs font-medium text-brand-500 hover:text-brand-600"
            >
              Forgot password?
            </Link>
          </div>

          {loginError && (
            <div className="flex items-center gap-2 rounded-xl border border-error-200 bg-error-50 p-3 text-theme-xs text-error-600 dark:border-error-500/20 dark:bg-error-500/10 dark:text-error-400">
              <Info className="size-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Signing In...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        {/* OR Divider */}
        <div className="relative my-5 text-center text-theme-xs text-gray-400 before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-gray-200 dark:before:bg-gray-800">
          <span className="relative bg-white px-2 uppercase tracking-wider dark:bg-gray-900">
            OR
          </span>
        </div>

        {/* Google Social Login */}
        <button
          type="button"
          onClick={() => handleSocialLogin("Google")}
          className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-theme-sm font-medium text-gray-700 shadow-theme-xs transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white/5"
        >
          <FcGoogle className="size-5 shrink-0" />
          Continue with Google
        </button>
      </AuthCard>
    </>
  );
};

export default LoginPage;

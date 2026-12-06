import React, { useEffect, useState } from "react";
import { useSendVerificationEmailMutation } from "../../features/auth/authApi";
import {
  Mail,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { Link } from "react-router-dom";

export const EmailVerificationStatus: React.FC = () => {
  const [sendVerification, { isLoading, isSuccess, isError, reset }] =
    useSendVerificationEmailMutation();
  const [showSuccess, setShowSuccess] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (isSuccess) {
      setShowSuccess(true);
      setCountdown(60);
      const timer = setTimeout(() => {
        setShowSuccess(false);
        reset();
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [isSuccess, reset]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleResend = async () => {
    if (countdown > 0) return;
    try {
      await sendVerification().unwrap();
    } catch (err) {
      console.error("Failed to send verification email", err);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 font-sans sm:p-6 dark:bg-gray-950">
      <div className="w-full max-w-[460px]">
        {/* Back to Login */}
        <div className="mb-4 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-theme-xs font-semibold text-brand-500 hover:text-brand-600 hover:underline sm:text-theme-sm"
          >
            <ArrowLeft className="size-4" />
            Back to Sign In
          </Link>
        </div>

        {/* Main Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-md sm:p-8 dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/10">
              <Mail className="size-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-gray-800 sm:text-2xl dark:text-white/90">
              Verify Your Email
            </h1>
            <p className="mt-1 text-theme-xs text-gray-500 sm:text-theme-sm dark:text-gray-400">
              We sent a verification link to your email inbox.
            </p>
          </div>

          {/* Instructions */}
          <div className="mb-6 space-y-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-4 text-theme-xs text-gray-700 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-300">
            <p className="flex items-start gap-2">
              <CheckCircle className="mt-0.5 size-4 shrink-0 text-success-500" />
              <span>Click the verification link in your email to activate your account.</span>
            </p>
            <p className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning-500" />
              <span>Check your spam or junk folder if you do not see it within a few minutes.</span>
            </p>
          </div>

          {/* Success Message */}
          {showSuccess && (
            <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-success-200 bg-success-50 p-3 text-theme-xs text-success-700 dark:border-success-500/20 dark:bg-success-500/10 dark:text-success-400">
              <CheckCircle className="size-4.5 shrink-0 text-success-500" />
              <div>
                <p className="font-semibold">Email sent!</p>
                <p className="text-[11px] opacity-90">Please check your inbox. Link expires in 24 hours.</p>
              </div>
            </div>
          )}

          {/* Error Message */}
          {isError && !showSuccess && (
            <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-error-200 bg-error-50 p-3 text-theme-xs text-error-700 dark:border-error-500/20 dark:bg-error-500/10 dark:text-error-400">
              <AlertCircle className="size-4.5 shrink-0 text-error-500" />
              <div>
                <p className="font-semibold">Failed to send email</p>
                <p className="text-[11px] opacity-90">Please try again later.</p>
              </div>
            </div>
          )}

          {/* Resend Button */}
          <button
            type="button"
            onClick={handleResend}
            disabled={isLoading || countdown > 0}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Sending Link...
              </>
            ) : countdown > 0 ? (
              <>
                <RefreshCw className="size-4" />
                Resend in {countdown}s
              </>
            ) : (
              <>
                <Mail className="size-4" />
                Resend Verification Email
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmailVerificationStatus;

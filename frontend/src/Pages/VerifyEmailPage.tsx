import React, { useEffect } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import { AuthCard } from "@/components/ui/reusableComponents";
import { useVerifyEmailQuery } from "@/features/auth/authApi";
import { useAuth } from "@/hooks/useAuth";
import { useAppDispatch } from "@/hooks/useAppStore";
import { setCredentials } from "@/features/auth/authSlice";
import PageMeta from "@/components/common/PageMeta";

const VerifyEmailPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const dispatch = useAppDispatch();
  const { data, isLoading, isError, error } = useVerifyEmailQuery(token!, {
    skip: !token,
  });

  const { isAuthenticated, isVerified, user } = useAuth();

  const isSuccess =
    (data as any)?.status === "success" ||
    (data as any)?.statusCode === 200 ||
    (data as any)?.success === true;

  useEffect(() => {
    if (isSuccess && user && !user.isVerified) {
      dispatch(
        setCredentials({
          user: { ...user, isVerified: true },
          remember: true,
        })
      );
    }
  }, [isSuccess, user, dispatch]);

  if (isAuthenticated && isVerified) {
    return <Navigate to="/dashboard" replace />;
  }

  let title = "Verifying Email...";
  let content = "Please wait while we confirm your email address.";
  let icon = <Loader2 className="size-10 animate-spin text-brand-500" />;

  if (!token) {
    title = "Invalid Link";
    icon = <XCircle className="size-10 text-error-500" />;
    content = "The verification link is missing or malformed.";
  } else if (!isLoading) {
    if (isSuccess) {
      title = "Email Verified!";
      icon = <CheckCircle className="size-10 text-success-500" />;
      content =
        "Your email has been successfully verified. You can now access your account and dashboard.";
    } else if (isError) {
      title = "Verification Failed";
      icon = <XCircle className="size-10 text-error-500" />;
      content =
        (error as any)?.data?.message ||
        (data as any)?.message ||
        "The verification link is invalid or has expired.";
    } else {
      title = "Invalid Link";
      icon = <XCircle className="size-10 text-error-500" />;
      content = "The verification link is missing or malformed.";
    }
  }

  return (
    <>
      <PageMeta
        title={`${title} | Taskora`}
        description="Verify your email address on Taskora"
      />
      <AuthCard
        title={title}
        subtitle=""
        footer={
          <Link
            to={isAuthenticated ? "/dashboard" : "/login"}
            className="font-semibold text-brand-500 hover:text-brand-600 hover:underline"
          >
            {isAuthenticated ? "Go to Dashboard" : "Go to Sign In"}
          </Link>
        }
      >
        <div className="flex flex-col items-center justify-center space-y-4 rounded-xl border border-gray-100 bg-gray-50/70 p-6 text-center dark:border-gray-800 dark:bg-gray-800/40">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-white shadow-theme-xs dark:bg-gray-800">
            {icon}
          </div>
          <p className="text-theme-sm font-medium leading-relaxed text-gray-600 dark:text-gray-300">
            {content}
          </p>

          {isSuccess && (
            <Link
              to={isAuthenticated ? "/dashboard" : "/login"}
              className="mt-2 inline-flex items-center justify-center rounded-lg bg-brand-500 px-5 py-2.5 text-center text-sm font-medium text-white shadow-theme-xs transition-colors hover:bg-brand-600"
            >
              {isAuthenticated ? "Continue to Dashboard" : "Sign In to Taskora"}
            </Link>
          )}
        </div>
      </AuthCard>
    </>
  );
};

export default VerifyEmailPage;

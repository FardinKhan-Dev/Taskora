import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

// Lazy import the user profile query from the feature API file
// (will be migrated to TS in Step 3 — for now we import it safely)
import { useGetUserProfileQuery } from '@/features/user/userApi';

const ProtectedRoute: React.FC = () => {
  const { isLoading: isAuthLoading, data } = useGetUserProfileQuery(undefined);
  const { isAuthenticated, isVerified } = useAuth();

  const isCheckingAuth = isAuthLoading && !data;

  if (isCheckingAuth) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
        <p className="ml-3 text-gray-700 dark:text-gray-300">Loading user session...</p>
      </div>
    );
  }

  if (isAuthenticated && isVerified) {
    return <Outlet />;
  }

  if (isAuthenticated && !isVerified) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
        <div className="max-w-lg w-full bg-white dark:bg-gray-800 shadow-md rounded-lg p-8 text-center">
          <div className="flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 dark:bg-blue-900 mx-auto">
            <svg
              className="h-8 w-8 text-brand-500 dark:text-brand-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h2 className="mt-6 text-2xl font-semibold text-gray-900 dark:text-gray-100">
            Email Verification Required
          </h2>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Your account is not verified. Please check your inbox for the verification email and
            follow the instructions to verify your account.
          </p>
          <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
            Tip: If you don&apos;t see the email, check your spam or promotions folder.
          </p>
        </div>
      </div>
    );
  }

  return <Navigate to="/login" replace />;
};

export default ProtectedRoute;

import React, { useEffect, useState } from 'react';
import { useSendVerificationEmailMutation } from '../../features/auth/authApi';
import { Button } from '../ui/reusableComponents/index';
import { Mail, CheckCircle, AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';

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
      console.error('Failed to send verification email', err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Back to Login */}
        <div className="mb-6 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Login
          </Link>
        </div>

        {/* Main Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-100 dark:border-gray-700">
          <div className="text-center mb-8">
            {/* Logo / Icon */}
            <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-4">
              <Mail className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Verify Your Email</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              We sent a verification link to your inbox
            </p>
          </div>

          {/* Instructions */}
          <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300 mb-6">
            <p className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
              <span>Click the link in the email to verify your account.</span>
            </p>
            <p className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <span>
                Check your <strong>spam/junk</strong> folder if you don’t see it.
              </span>
            </p>
          </div>

          {/* Success Message */}
          {showSuccess && (
            <div className="mb-5 p-4 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-lg flex items-center gap-3 text-emerald-700 dark:text-emerald-300">
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
              <div>
                <p className="font-medium">Email sent!</p>
                <p className="text-xs">Check your inbox. Link expires in 24 hours.</p>
              </div>
            </div>
          )}

          {/* Error Message */}
          {isError && !showSuccess && (
            <div className="mb-5 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-3 text-red-700 dark:text-red-300">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <div>
                <p className="font-medium">Failed to send email</p>
                <p className="text-xs">Please try again later.</p>
              </div>
            </div>
          )}

          {/* Resend Button */}
          <Button
            onClick={handleResend}
            loading={isLoading}
            disabled={isLoading || countdown > 0}
            className={`
              w-full flex items-center justify-center gap-2 py-3 px-4 
              text-sm font-semibold rounded-xl transition-all duration-200
              ${
                countdown > 0
                  ? 'bg-gray-600 text-white cursor-not-allowed'
                  : 'text-white shadow-lg hover:shadow-xl transform hover:-translate-y-0.5'
              }
              focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-800
            `}
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Sending...
              </>
            ) : countdown > 0 ? (
              <>
                <RefreshCw className="w-4 h-4" />
                Resend in {countdown}s
              </>
            ) : (
              <>
                <Mail className="w-4 h-4" />
                Resend Verification Email
              </>
            )}
          </Button>

          {/* Help & Support */}
          <div className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400 space-y-1">
            <p>Still no email?</p>
            <a
              href="mailto:support@yourapp.com"
              className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
            >
              Contact Support
            </a>
          </div>
        </div>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-gray-500 dark:text-gray-400">
          © {new Date().getFullYear()} TaskFlow. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default EmailVerificationStatus;

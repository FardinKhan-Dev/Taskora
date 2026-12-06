import React from "react";
import { Link } from "react-router-dom";
import { CheckSquare } from "lucide-react";

export interface AuthCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const AuthCard: React.FC<AuthCardProps> = ({
  title,
  subtitle,
  children,
  footer,
}) => (
  <div className="relative flex min-h-screen w-full items-center justify-center bg-gray-50 p-4 font-sans sm:p-6 dark:bg-gray-950">
    {/* Subtle brand glow in dark mode */}
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-40 -right-40 size-96 rounded-full bg-brand-500/10 blur-3xl dark:bg-brand-500/15" />
      <div className="absolute -bottom-40 -left-40 size-96 rounded-full bg-brand-600/10 blur-3xl dark:bg-brand-600/15" />
    </div>

    <div className="relative z-10 flex w-full max-w-[460px] flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-md sm:p-8 dark:border-gray-800 dark:bg-gray-900">
      {/* Top Logo */}
      <div className="mb-4 flex flex-col items-center">
        <Link
          to="/"
          className="flex size-11 items-center justify-center rounded-xl bg-brand-500 text-white shadow-theme-xs transition hover:bg-brand-600"
          aria-label="Home"
        >
          <CheckSquare className="size-6" />
        </Link>
      </div>

      {/* Header */}
      <div className="mb-6 flex flex-col gap-1.5 text-center">
        <h1 className="text-xl font-bold tracking-tight text-gray-800 sm:text-2xl dark:text-white/90">
          {title}
        </h1>
        {subtitle && (
          <p className="text-theme-xs text-gray-500 sm:text-theme-sm dark:text-gray-400">
            {subtitle}
          </p>
        )}
      </div>

      {/* Form Content */}
      <div className="flex-1">{children}</div>

      {/* Footer */}
      {footer && (
        <div className="mt-6 border-t border-gray-100 pt-4 text-center text-theme-xs text-gray-600 sm:text-theme-sm dark:border-gray-800 dark:text-gray-400">
          {footer}
        </div>
      )}
    </div>
  </div>
);

import React from "react";
import { Loader2, X } from "lucide-react";

export const MODAL_CARD_CLASS =
  "mx-auto w-full overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-md dark:border-gray-800 dark:bg-gray-900";

export const MODAL_LABEL_CLASS =
  "mb-1.5 block text-theme-sm font-medium text-gray-700 dark:text-gray-300";

export const MODAL_INPUT_CLASS =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-500/15 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90 dark:placeholder:text-gray-500 dark:focus:border-brand-500 dark:focus:bg-gray-800";

interface FormModalHeaderProps {
  title: string;
  subtitle: string;
  onClose: () => void;
}

/** Shared TailAdmin header for task and project modal forms. */
export const FormModalHeader: React.FC<FormModalHeaderProps> = ({
  title,
  subtitle,
  onClose,
}) => (
  <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6 dark:border-gray-800">
    <div className="min-w-0">
      <h4 className="text-lg font-semibold text-gray-800 sm:text-xl dark:text-white/90">
        {title}
      </h4>
      <p className="mt-1 text-theme-xs text-gray-500 sm:text-theme-sm dark:text-gray-400">
        {subtitle}
      </p>
    </div>
    <button
      type="button"
      onClick={onClose}
      aria-label="Close modal"
      className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-white/5 dark:hover:text-gray-200"
    >
      <X className="size-5" />
    </button>
  </div>
);

interface FormModalFooterProps {
  metaText: React.ReactNode;
  onClose: () => void;
  isSubmitting: boolean;
  submitLabel: string;
  submittingLabel: string;
  submitIcon?: React.ReactNode;
}

/** Shared TailAdmin responsive footer for task and project modal forms. */
export const FormModalFooter: React.FC<FormModalFooterProps> = ({
  metaText,
  onClose,
  isSubmitting,
  submitLabel,
  submittingLabel,
  submitIcon,
}) => (
  <div className="mt-5 flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
    <p className="text-theme-xs text-gray-500 dark:text-gray-400">{metaText}</p>

    <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
      <button
        type="button"
        onClick={onClose}
        disabled={isSubmitting}
        className="w-full cursor-pointer rounded-lg border border-gray-200 bg-white px-4 py-2 text-theme-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white/5"
      >
        Cancel
      </button>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 py-2 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            {submittingLabel}
          </>
        ) : (
          <>
            {submitIcon}
            {submitLabel}
          </>
        )}
      </button>
    </div>
  </div>
);


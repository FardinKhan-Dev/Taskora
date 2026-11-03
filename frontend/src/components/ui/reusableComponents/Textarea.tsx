import React, { forwardRef } from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  required?: boolean;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, required, className = '', error, rows = 4, ...props }, ref) => (
    <div className="flex flex-col gap-2 w-full">
      {label && (
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        rows={rows}
        required={required}
        className={`w-full px-3 py-2 border-2 rounded-lg focus:outline-none transition 
                    bg-white dark:bg-[#18181b] dark:text-white resize-none
                    ${
                      error
                        ? 'border-red-500 focus:border-red-500'
                        : 'border-gray-300 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400'
                    } 
                    ${className}`}
        {...props}
      />
      {error && (
        <p className="text-xs text-red-500 mt-1 flex items-center gap-1">{error}</p>
      )}
    </div>
  )
);

Textarea.displayName = 'Textarea';

import React, { forwardRef } from 'react';
import { Info } from 'lucide-react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  required?: boolean;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, type = 'text', required, className = '', error, ...props }, ref) => (
    <div className="flex flex-col gap-2">
      {label && (
        <label className="text-sm font-medium text-white/70">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <input
        ref={ref}
        type={type}
        required={required}
        className={`w-full px-3 py-2 border rounded-lg focus:outline-none transition 
                    bg-white/5 text-white placeholder-white/30
                    ${error ? 'border-red-500 focus:border-red-500' : 'border-white/10 focus:border-brand-500 focus:bg-white/10'} 
                    ${className}`}
        {...props}
      />
      {error && (
        <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
          <Info className="w-4 h-4" /> {error}
        </p>
      )}
    </div>
  )
);

Input.displayName = 'Input';

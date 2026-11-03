import React, { useState, forwardRef } from 'react';
import { Eye, EyeOff, Info } from 'lucide-react';

export interface PasswordFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  required?: boolean;
  error?: string;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  ({ label = 'Password', required, error, className = '', ...props }, ref) => {
    const [isVisible, setIsVisible] = useState(false);
    const toggleVisibility = () => setIsVisible(!isVisible);

    return (
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-white/70">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <div className="relative">
          <input
            ref={ref}
            required={required}
            type={isVisible ? 'text' : 'password'}
            className={`w-full px-3 py-2 pr-10 border rounded-lg focus:outline-none transition 
                        bg-white/5 text-white placeholder-white/30
                        ${error ? 'border-red-500 focus:border-red-500' : 'border-white/10 focus:border-brand-500 focus:bg-white/10'} ${className}`}
            {...props}
          />
          <button
            type="button"
            onClick={toggleVisibility}
            aria-label={isVisible ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300 transition"
          >
            {isVisible ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
        {error && (
          <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
            <Info className="w-4 h-4" /> {error}
          </p>
        )}
      </div>
    );
  }
);

PasswordField.displayName = 'PasswordField';

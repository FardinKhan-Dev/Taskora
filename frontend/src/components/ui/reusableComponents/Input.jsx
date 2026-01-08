import { forwardRef } from 'react';
import { Info } from 'lucide-react';

export const Input = forwardRef(({ label, type = 'text', required, className = '', error, ...props }, ref) => (
    <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {label} {required && <span className="text-red-500">*</span>}
        </label>
        <input
            ref={ref}
            type={type}
            required={required}
            className={`w-full px-3 py-2 border-2 rounded-lg focus:outline-none transition 
                        bg-white dark:bg-[#18181b] dark:text-white
                        ${error ? 'border-red-500 focus:border-red-500' : 'border-gray-300 dark:border-[#3f3f46] focus:border-blue-500 dark:focus:border-blue-400'} 
                        ${className}`}
            {...props}
        />
        {error && (
            <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                <Info className="w-4 h-4" /> {error}
            </p>
        )}
    </div>
));
import { useState, forwardRef } from 'react'; 
import { Eye, EyeOff, Info } from 'lucide-react';

export const PasswordField = forwardRef(({ label = 'Password', required, error, ...props }, ref) => {
    const [isVisible, setIsVisible] = useState(false);
    const toggleVisibility = () => setIsVisible(!isVisible);

    return (
        <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            <div className="relative">
                <input
                    ref={ref}
                    required={required}
                    type={isVisible ? "text" : "password"}
                    className={`w-full px-3 py-2 pr-10 border-2 rounded-lg focus:outline-none transition 
                                bg-white dark:bg-[#18181b] dark:text-white
                                ${error ? 'border-red-500 focus:border-red-500' : 'border-gray-300 dark:border-[#3f3f46] focus:border-blue-500 dark:focus:border-blue-400'}`}
                    {...props}
                />
                <button
                    type="button"
                    onClick={toggleVisibility}
                    aria-label={isVisible ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition"
                >
                    {isVisible ? (
                        <EyeOff className="w-5 h-5" />
                    ) : (
                        <Eye className="w-5 h-5" />
                    )}
                </button>
            </div>
            {error && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <Info className="w-4 h-4" /> {error}
                </p>
            )}
        </div>
    );
});
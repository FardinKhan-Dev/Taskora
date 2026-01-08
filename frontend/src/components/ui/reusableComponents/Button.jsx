import { forwardRef } from 'react';
 import { Loader2 } from 'lucide-react';



export const Button = forwardRef(({ children, variant = 'primary', loading, className = '', ...props }, ref) => {
    const baseClasses = "w-full font-medium py-2.5 rounded-lg transition flex items-center justify-center gap-2";
    
    let variantClasses = '';
    if (variant === 'primary') {
        variantClasses = 'bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-500 dark:hover:bg-blue-600 shadow-md hover:shadow-lg disabled:opacity-50';
    } else if (variant === 'secondary') {
        variantClasses = 'bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-100 shadow-sm disabled:opacity-50';
    } else if (variant === 'social') {
        variantClasses = 'border-2 border-gray-300 dark:border-[#3f3f46] hover:bg-blue-600 hover:border-transparent dark:hover:bg-blue-600 text-gray-700 dark:text-gray-200 hover:text-white';
    } else if (variant === 'outline') {
        variantClasses = 'border border-gray-300 dark:border-gray-600 bg-transparent text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50';
    }

    return (
        <button
            ref={ref}
            className={`${baseClasses} ${variantClasses} ${className}`}
            disabled={loading || props.disabled}
            {...props}
        >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : children}
        </button>
    );
});
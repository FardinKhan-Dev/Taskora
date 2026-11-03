import React, { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'social' | 'outline';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, variant = 'primary', loading, className = '', disabled, ...props }, ref) => {
    const baseClasses =
      'w-full font-medium py-2.5 rounded-lg transition flex items-center justify-center gap-2';

    let variantClasses = '';
    if (variant === 'primary') {
      variantClasses = 'bg-white text-black hover:bg-white/90 active:scale-[0.98]';
    } else if (variant === 'secondary') {
      variantClasses = 'bg-white/10 hover:bg-white/20 text-white active:scale-[0.98]';
    } else if (variant === 'social') {
      variantClasses = 'border border-white/10 hover:bg-white/5 text-white active:scale-[0.98]';
    } else if (variant === 'outline') {
      variantClasses =
        'border border-white/10 bg-transparent text-white hover:bg-white/5 active:scale-[0.98]';
    }

    return (
      <button
        ref={ref}
        className={`${baseClasses} ${variantClasses} ${className}`}
        disabled={loading || disabled}
        {...props}
      >
        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : children}
      </button>
    );
  }
);

Button.displayName = 'Button';

import React from 'react';
import { Button } from './Button';

export interface SocialButtonProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}

export const SocialButton: React.FC<SocialButtonProps> = ({
  children,
  icon,
  onClick,
  className = '',
  type = 'button',
  disabled,
}) => (
  <Button
    type={type}
    disabled={disabled}
    onClick={onClick}
    variant="social"
    className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 ${className}`}
  >
    {icon}
    <span className="font-medium">{children}</span>
  </Button>
);

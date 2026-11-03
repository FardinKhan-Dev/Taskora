import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

export interface CardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  glass?: boolean;
}

const Card: React.FC<CardProps> = ({
  children,
  className = '',
  hover = true,
  glass = true,
  ...props
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={hover ? { y: -4, scale: 1.01 } : {}}
      className={`
        relative overflow-hidden rounded-2xl
        ${
          glass
            ? 'bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-white/20 dark:border-gray-700/50'
            : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
        }
        shadow-lg hover:shadow-xl transition-all duration-300
        ${className}
      `}
      {...props}
    >
      {/* Optional Glow */}
      {glass && (
        <div className="absolute inset-0 bg-gradient-to-br from-blue-400/10 to-purple-600/10 opacity-0 hover:opacity-100 transition-opacity pointer-events-none" />
      )}

      <div className="relative z-10">{children}</div>
    </motion.div>
  );
};

export default Card;

export interface CardHeaderProps {
  children: React.ReactNode;
  className?: string;
}

export const CardHeader: React.FC<CardHeaderProps> = ({ children, className = '' }) => (
  <div className={`px-6 pt-6 pb-4 ${className}`}>{children}</div>
);

export interface CardTitleProps {
  children: React.ReactNode;
  className?: string;
}

export const CardTitle: React.FC<CardTitleProps> = ({ children, className = '' }) => (
  <h3 className={`text-2xl font-bold text-gray-900 dark:text-white ${className}`}>
    {children}
  </h3>
);

export interface CardContentProps {
  children: React.ReactNode;
  className?: string;
}

export const CardContent: React.FC<CardContentProps> = ({ children, className = '' }) => (
  <div className={`px-6 pb-6 ${className}`}>{children}</div>
);

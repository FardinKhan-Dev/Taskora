import React from 'react';

export interface AuthCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const AuthCard: React.FC<AuthCardProps> = ({ title, subtitle, children, footer }) => (
  <div className="flex min-h-screen w-full items-center justify-center bg-[#0c0c0c] p-4 text-white font-sans selection:bg-brand-500/30 relative overflow-hidden">
    {/* Optional background element mimicking landing page video/blur */}
    <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-brand-900/20 via-[#0c0c0c] to-[#0c0c0c]" />

    <div className="liquid-glass rounded-3xl shadow-2xl flex w-full max-w-sm flex-col gap-6 p-8 relative z-10 border border-white/10">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-white">{title}</h1>
        {subtitle && <p className="text-sm font-medium text-white/60">{subtitle}</p>}
      </div>

      {children}

      {footer && (
        <div className="text-sm text-center text-white/70 font-medium">{footer}</div>
      )}
    </div>
  </div>
);

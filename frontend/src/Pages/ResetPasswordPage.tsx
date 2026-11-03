import React, { useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Lock, Info } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthCard, PasswordField } from '@/components/ui/reusableComponents';
import { useResetPasswordMutation } from '@/features/auth/authApi';
import { resetForgotPasswordSchema } from '@/utils/schemas/authSchemas';
import { useAuth } from '@/hooks/useAuth';
import PageMeta from '@/components/common/PageMeta';

const AnyPasswordField = PasswordField as any;

const ResetPasswordPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const { register, handleSubmit, watch, formState: { errors } } = useForm<any>({ resolver: zodResolver(resetForgotPasswordSchema) });
  const password = watch("newPassword", ""); 
  const [resetPassword, { isLoading, error }] = useResetPasswordMutation();
  const [passwordReset, setPasswordReset] = useState(false);
  
  const { isAuthenticated } = useAuth();
  
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!token) {
    return <Navigate to="/forgot-password" replace />;
  }

  const onSubmit = async (data: any) => {
    try {
      await resetPassword({ 
        token, 
        newPassword: data.newPassword, 
        confirmPassword: data.confirmPassword 
      }).unwrap();
      setPasswordReset(true);
    } catch (err) {
      console.error('Password Reset Failed:', err);
    }
  };
  
  const resetError = (error as any)?.data?.message || null;

  if (passwordReset) {
    return (
      <>
        <PageMeta title="Password Reset Success | Task Management" description="Your password has been reset" />
        <AuthCard 
          title="Success!"
          subtitle="Your password has been successfully updated. You can now sign in with your new password."
          footer={
            <Link to="/login" className="text-white hover:text-white/80 font-bold transition-all underline decoration-white/30 hover:decoration-white">
              Proceed to Sign In
            </Link>
          }
        >
          <div className="p-4 text-center bg-green-500/10 text-green-400 rounded-xl flex items-center justify-center gap-2 border border-green-500/30 font-medium">
            <Lock className="w-5 h-5" /> Password changed.
          </div>
        </AuthCard>
      </>
    );
  }

  return (
    <>
      <PageMeta title="Reset Password | Task Management" description="Set your new password" />
      <AuthCard 
        title="Set New Password"
        subtitle="Please enter and confirm your new password below."
        footer={
          <Link to="/login" className="text-white hover:text-white/80 font-bold transition-all underline decoration-white/30 hover:decoration-white">
            Back to Sign In
          </Link>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
          <AnyPasswordField 
            label="New Password" 
            placeholder="Create new password"
            {...register("newPassword", {
              required: "New password is required.",
              minLength: {
                value: 8,
                message: "Password must be at least 8 characters."
              }
            })}
            error={errors.newPassword?.message}
          />
          
          <AnyPasswordField 
            label="Confirm New Password" 
            placeholder="Repeat new password"
            {...register("confirmPassword", {
              required: "Please confirm your new password.",
              validate: (value) => value === password || "Passwords do not match."
            })}
            error={errors.confirmPassword?.message}
          />

          {resetError && (
            <div className="text-sm text-red-500 bg-red-500/10 p-3 rounded-xl border border-red-500/30 flex items-center justify-center gap-2 font-medium">
              <Info className="w-4 h-4" /> {resetError}
            </div>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full py-3 px-4 bg-white text-black rounded-full font-semibold shadow-md hover:bg-white/90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
          >
            {isLoading ? <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : "Reset Password"}
          </button>
        </form>
      </AuthCard>
    </>
  );
};

export default ResetPasswordPage;

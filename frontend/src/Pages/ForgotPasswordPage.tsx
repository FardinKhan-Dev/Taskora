import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Mail, Info, ArrowLeft } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthCard, Input } from '@/components/ui/reusableComponents';
import { forgotPasswordSchema } from '@/utils/schemas/authSchemas';
import { useForgotPasswordMutation } from '@/features/auth/authApi';
import PageMeta from '@/components/common/PageMeta';

const AnyInput = Input as any;

const ForgotPasswordPage: React.FC = () => {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(forgotPasswordSchema) });
  const [forgotPassword, { isLoading, error }] = useForgotPasswordMutation();
  const [emailSent, setEmailSent] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  const onSubmit = async (data: any) => {
    setSubmittedEmail(data.email);
    try {
      await forgotPassword(data.email).unwrap();
      setEmailSent(true);
    } catch (err) {
      console.error('Forgot Password Request Failed:', err);
    }
  };
  
  const requestError = (error as any)?.data?.message || null;

  if (emailSent) {
    return (
      <>
        <PageMeta title="Email Sent | Task Management" description="Password reset email sent" />
        <AuthCard 
          title="Email Sent!"
          subtitle="Please check your inbox (and spam folder) for a link to reset your password."
          footer={
            <Link to="/login" className="text-white hover:text-white/80 font-bold transition-all underline decoration-white/30 hover:decoration-white flex items-center justify-center gap-1">
              <ArrowLeft className="w-4 h-4" /> Back to Sign In
            </Link>
          }
        >
          <div className="p-4 text-center bg-green-500/10 text-green-400 rounded-xl flex items-center justify-center gap-2 border border-green-500/30 font-medium">
            <Mail className="w-5 h-5" /> Instructions sent to **{submittedEmail}**
          </div>
        </AuthCard>
      </>
    );
  }

  return (
    <>
      <PageMeta title="Forgot Password | Task Management" description="Reset your password" />
      <AuthCard 
        title="Forgot Password"
        subtitle="Enter your email address and we'll send you a link to reset your password."
        footer={
          <Link to="/login" className="text-white hover:text-white/80 font-bold transition-all underline decoration-white/30 hover:decoration-white flex items-center justify-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Back to Sign In
          </Link>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <AnyInput 
            label="Email Address" 
            type="email" 
            placeholder="Enter your registered email"
            icon={<Mail className="w-5 h-5 text-gray-400" />}
            {...register("email", { 
              required: "Email is required to reset password.",
              pattern: {
                value: /^\S+@\S+$/i,
                message: "Invalid email address."
              }
            })}
            error={errors.email?.message} 
          />

          {requestError && (
            <div className="text-sm text-red-500 bg-red-500/10 p-3 rounded-xl border border-red-500/30 flex items-center justify-center gap-2 font-medium">
              <Info className="w-4 h-4" /> {requestError}
            </div>
          )}
          
          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full py-3 px-4 bg-white text-black rounded-full font-semibold shadow-md hover:bg-white/90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : "Send Reset Link"}
          </button>
        </form>
      </AuthCard>
    </>
  );
};

export default ForgotPasswordPage;

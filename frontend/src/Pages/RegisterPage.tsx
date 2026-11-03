import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Info } from 'lucide-react';
import { AuthCard, Input, PasswordField } from '@/components/ui/reusableComponents';
import { useRegisterMutation } from '@/features/auth/authApi'; 
import { useAuth } from '@/hooks/useAuth';
import { registerSchema } from '@/utils/schemas/authSchemas';
import { EmailVerificationStatus } from '@/components/user/EmailVerificationStatus';
import PageMeta from '@/components/common/PageMeta';

const AnyInput = Input as any;
const AnyPasswordField = PasswordField as any;

const RegisterPage: React.FC = () => {
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm<any>({
    resolver: zodResolver(registerSchema)
  });
  const password = watch("password", ""); 

  const { isAuthenticated, isVerified } = useAuth();
  const [registerUser, { isLoading, error }] = useRegisterMutation();

  if (registrationSuccess && !isVerified) {
    return <EmailVerificationStatus />;
  }

  if (isAuthenticated && isVerified) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (data: any) => {
    try {
      await registerUser({ name: data.name, email: data.email, password: data.password }).unwrap();
      setRegistrationSuccess(true);
    } catch (err) {
      console.error('Registration Failed:', err);
    }
  };

  const registerError = (error as any)?.data?.message || null;

  return (
    <>
      <PageMeta title="Create Account | Task Management" description="Create a new account" />
      <AuthCard 
        title="Create your account"
        subtitle="and start managing your tasks with AI"
        footer={
          <>
            Already have an account?&nbsp;
            <Link to="/login" className="text-white hover:text-white/80 font-bold transition-all underline decoration-white/30 hover:decoration-white">
              Sign In
            </Link>
          </>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
          <AnyInput 
            label="Full Name" 
            type="text" 
            placeholder="Enter your name"
            {...register("name", { required: "Please fill out this field." })}
            error={errors.name?.message} 
          />
          
          <AnyInput 
            label="Email Address" 
            type="email" 
            placeholder="Enter your email"
            {...register("email", { 
              required: "Please fill out this field.",
              pattern: {
                value: /^\S+@\S+$/i,
                message: "Invalid email address."
              }
            })}
            error={errors.email?.message || registerError}
          />

          <AnyPasswordField 
            label="Password" 
            placeholder="Create a password"
            {...register("password", {
              required: "Please fill out this field.",
              minLength: {
                value: 8,
                message: "Password must be at least 8 characters."
              }
            })}
            error={errors.password?.message}
          />
          
          <AnyPasswordField 
            label="Confirm Password" 
            placeholder="Repeat password"
            {...register("confirmPassword", {
              required: "Please fill out this field.",
              validate: (value) => value === password || "Passwords do not match."
            })}
            error={errors.confirmPassword?.message}
          />

          {registerError && (
            <div className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 p-3 rounded-xl border border-red-200 dark:border-red-500/30 flex items-center justify-center gap-2 font-medium">
              <Info className="w-4 h-4" /> {registerError}
            </div>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full py-3 px-4 mt-2 bg-white text-black rounded-full font-semibold shadow-md hover:bg-white/90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : "Sign Up"}
          </button>
        </form>
      </AuthCard>
    </>
  );
};

export default RegisterPage;

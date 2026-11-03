import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Info } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FcGoogle } from 'react-icons/fc';
import { AuthCard, Input, PasswordField } from '@/components/ui/reusableComponents';
import { useLoginMutation } from '@/features/auth/authApi';
import { loginSchema } from '@/utils/schemas/authSchemas';
import { useAuth } from '@/hooks/useAuth';
import PageMeta from '@/components/common/PageMeta';

const AnyInput = Input as any;
const AnyPasswordField = PasswordField as any;

const LoginPage: React.FC = () => {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      remember: false,
    },
  });

  const { isAuthenticated, isVerified } = useAuth();
  const [login, { isLoading, error }] = useLoginMutation();

  if (isAuthenticated && isVerified) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (data: any) => {
    try {
      await login({ email: data.email, password: data.password, remember: data.remember }).unwrap();
    } catch (err) {
      console.error('Login Failed:', err);
    }
  };

  const handleSocialLogin = (provider: string) => {
    window.location.href = `${import.meta.env.VITE_API_URL}/api/v1/auth/${provider.toLowerCase()}`;
  };

  const loginError = (error as any)?.data?.message || null;

  return (
    <>
      <PageMeta title="Sign In | Task Management" description="Sign in to your account" />
      <AuthCard
        title="Sign in to your account"
        subtitle="to continue to your AI Task Manager"
        footer={
          <>
            Need to create an account?&nbsp;
            <Link to="/register" className="text-white hover:text-white/80 font-bold transition-all underline decoration-white/30 hover:decoration-white">
              Sign Up
            </Link>
          </>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
          <AnyInput
            label="Email Address"
            type="email"
            placeholder="Enter your email"
            {...register("email", { required: "Please fill out this field." })}
            error={errors.email?.message}
          />

          <AnyPasswordField
            label="Password"
            placeholder="Enter your password"
            {...register("password", { required: "Please fill out this field." })}
            error={errors.password?.message}
          />

          <div className="flex w-full items-center justify-between px-1 py-1">
            <label className="flex items-center gap-2 cursor-pointer group">
              <input
                type="checkbox"
                {...register("remember")}
                className="w-4 h-4 rounded border-gray-300 text-brand-500 focus:ring-2 focus:ring-brand-500 dark:bg-white/[0.05] dark:border-gray-700 cursor-pointer transition-all"
              />
              <span className="text-sm font-medium text-white/60 group-hover:text-white transition-colors">Remember me</span>
            </label>
            <Link to="/forgotPassword" className="text-sm font-medium text-white/60 hover:text-white transition-colors">
              Forgot password?
            </Link>
          </div>
          
          {loginError && (
            <div className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 p-3 rounded-xl border border-red-200 dark:border-red-500/30 flex items-center justify-center gap-2 font-medium">
              <Info className="w-4 h-4" /> {loginError}
            </div>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full py-3 px-4 bg-white text-black rounded-full font-semibold shadow-md hover:bg-white/90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : "Sign In"}
          </button>
        </form>

        <div className="flex items-center gap-4 my-6">
          <div className="flex-1 h-px bg-white/10"></div>
          <p className="text-xs font-bold text-white/40 uppercase tracking-wider shrink-0">OR</p>
          <div className="flex-1 h-px bg-white/10"></div>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={() => handleSocialLogin('Google')}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-white/10 bg-transparent text-white rounded-xl font-semibold hover:bg-white/5 transition-all"
          >
             <FcGoogle className="w-5 h-5" />
             Continue with Google
          </button>
        </div>
      </AuthCard>
    </>
  );
};

export default LoginPage;

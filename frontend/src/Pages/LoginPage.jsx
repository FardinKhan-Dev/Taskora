import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Badge, Info } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FcGoogle } from 'react-icons/fc';
import { AuthCard, Input, PasswordField, Button, SocialButton } from '../components/ui/reusableComponents/index.js';
import { useLoginMutation } from '../features/auth/authApi';
import { loginSchema } from '../../../backend/src/utils/schemas/authSchemas.js';
import { useAuth } from '../hooks/useAuth';

const LoginPage = () => {
    const { register, handleSubmit, formState: { errors }, watch } = useForm({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            remember: false,
        },
    });


    const { isAuthenticated, isVerified } = useAuth();

    const [login, { isLoading, error }] = useLoginMutation();

    watch("remember");

    if (isAuthenticated && isVerified) {
        return <Navigate to="/dashboard" replace />;
    }




    const onSubmit = async (data) => {

        try {
            await login({ email: data.email, password: data.password, remember: data.remember }).unwrap();
        } catch (err) {
            console.error('Login Failed:', err);
        }
    };

    const handleSocialLogin = (provider) => {
        window.location.href = `http://localhost:3000/api/v1/auth/${provider.toLowerCase()}`;
        console.log(`${provider} login initiated. Redirecting...`);
    };

    const loginError = error?.data?.message || null;

    return (
        <AuthCard
            title="Sign in to your account"
            subtitle="to continue to your AI Task Manager"
            footer={
                <>
                    Need to create an account?&nbsp;
                    <Link to="/register" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition">
                        Sign Up
                    </Link>
                </>
            }
        >
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">

                <Input
                    label="Email Address"
                    type="email"
                    placeholder="Enter your email"
                    {...register("email", {
                        required: "Please fill out this field."
                    })}
                    error={errors.email?.message}
                />

                <PasswordField
                    label="Password"
                    placeholder="Enter your password"
                    {...register("password", {
                        required: "Please fill out this field."
                    })}
                    error={errors.password?.message}
                />

                <div className="flex w-full items-center justify-between px-1 py-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            {...register("remember")}
                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:checked:bg-blue-500 cursor-pointer"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300">Remember me</span>
                    </label>
                    <Link to="/forgotPassword" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition">
                        Forgot password?
                    </Link>
                </div>
                {loginError && (
                    <div className="text-sm text-red-500 text-center bg-red-50/50 dark:bg-red-900/20 p-2 rounded-lg border border-red-200 dark:border-red-800 flex items-center justify-center gap-2">
                        <Info className="w-4 h-4" /> {loginError}
                    </div>
                )}

                <Button type="submit" loading={isLoading}>
                    Sign In
                </Button>
            </form>
            <div className="flex items-center gap-4">
                <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700"></div>
                <p className="text-xs text-gray-500 dark:text-gray-400 shrink-0">OR</p>
                <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700"></div>
            </div>

            <div className="flex flex-col gap-3">
                <SocialButton
                    icon={ <FcGoogle className='w-5 h-5' />}
                    onClick={() => handleSocialLogin('Google')}
                >
                    Continue with Google
                </SocialButton>
            </div>
        </AuthCard>
    );
};

export default LoginPage;

import React, { useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Lock, Info } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthCard, PasswordField, Button } from '../components/ui/reusableComponents/index.js';
import { useResetPasswordMutation } from '../features/auth/authApi';
import { resetForgotPasswordSchema } from '../../../backend/src/utils/schemas/authSchemas.js';
import { useAuth } from '../hooks/useAuth';


const ResetPasswordPage = () => {
    const { token } = useParams();
    const { register, handleSubmit, watch, formState: { errors } } = useForm({resolver: zodResolver(resetForgotPasswordSchema)});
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

    const onSubmit = async (data) => {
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
    
    const resetError = error?.data?.message || null;


    if (passwordReset) {
        return (
            <AuthCard 
                title="Success!"
                subtitle="Your password has been successfully updated. You can now sign in with your new password."
                footer={
                    <Link to="/login" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition">
                        Proceed to Sign In
                    </Link>
                }
            >
                <div className="p-4 text-center bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 rounded-lg flex items-center justify-center gap-2">
                    <Lock className="w-5 h-5" /> Password changed.
                </div>
            </AuthCard>
        );
    }

    return (
        <AuthCard 
            title="Set New Password"
            subtitle="Please enter and confirm your new password below."
            footer={
                <Link to="/login" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition">
                    Back to Sign In
                </Link>
            }
        >
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                
                <PasswordField 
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
                
                 <PasswordField 
                    label="Confirm New Password" 
                    placeholder="Repeat new password"
                    {...register("confirmPassword", {
                        required: "Please confirm your new password.",
                        validate: (value) => 
                            value === password || "Passwords do not match."
                    })}
                    error={errors.confirmPassword?.message}
                />

                {resetError && (
                    <div className="text-sm text-red-500 text-center bg-red-50/50 dark:bg-red-900/20 p-2 rounded-lg border border-red-200 dark:border-red-800 flex items-center justify-center gap-2">
                        <Info className="w-4 h-4" /> {resetError}
                    </div>
                )}

                <Button type="submit" loading={isLoading}>
                    Reset Password
                </Button>
            </form>
        </AuthCard>
    );
};

export default ResetPasswordPage;
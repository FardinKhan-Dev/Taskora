import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Mail, Info, ArrowLeft } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthCard, Input, Button } from '../components/ui/reusableComponents/index.js';
import { forgotPasswordSchema } from '../../../backend/src/utils/schemas/authSchemas.js';
import { useForgotPasswordMutation } from '../features/auth/authApi';


const ForgotPasswordPage = () => {
    const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(forgotPasswordSchema) });
    const [forgotPassword, { isLoading, error }] = useForgotPasswordMutation();
    const [emailSent, setEmailSent] = useState(false);
    const [submittedEmail, setSubmittedEmail] = useState('');

    const onSubmit = async (data) => {
        setSubmittedEmail(data.email);
        try {
            await forgotPassword(data.email).unwrap();
            setEmailSent(true);
        } catch (err) {
            console.error('Forgot Password Request Failed:', err);
        }
    };
    
    const requestError = error?.data?.message || null;

    if (emailSent) {
        return (
            <AuthCard 
                title="Email Sent!"
                subtitle="Please check your inbox (and spam folder) for a link to reset your password."
                footer={
                    <Link to="/login" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition flex items-center justify-center gap-1">
                        <ArrowLeft className="w-4 h-4" /> Back to Sign In
                    </Link>
                }
            >
                <div className="p-4 text-center bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 rounded-lg flex items-center justify-center gap-2">
                    <Mail className="w-5 h-5" /> Instructions sent to **{submittedEmail}**
                </div>
            </AuthCard>
        );
    }


    return (
        <AuthCard 
            title="Forgot Password"
            subtitle="Enter your email address and we'll send you a link to reset your password."
            footer={
                <Link to="/login" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition">
                    <ArrowLeft className="w-4 h-4 mr-1" /> Back to Sign In
                </Link>
            }
        >
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
                
                <Input 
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
                    <div className="text-sm text-red-500 text-center bg-red-50/50 dark:bg-red-900/20 p-2 rounded-lg border border-red-200 dark:border-red-800 flex items-center justify-center gap-2">
                        <Info className="w-4 h-4" /> {requestError}
                    </div>
                )}
                
                <Button type="submit" loading={isLoading}>
                    Send Reset Link
                </Button>
            </form>
        </AuthCard>
    );
};

export default ForgotPasswordPage;
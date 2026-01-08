import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthCard, Input, PasswordField, Button } from '../components/ui/reusableComponents/index.js';
import { useRegisterMutation } from '../features/auth/authApi'; 
import { useAuth } from '../hooks/useAuth';
import { registerSchema } from '../../../backend/src/utils/schemas/authSchemas.js'
import { EmailVerificationStatus } from '../components/user/EmailVerificationStatus';

const RegisterPage = () => {
const [registrationSuccess, setRegistrationSuccess] = useState(false);

    const { register, handleSubmit, watch, formState: { errors } } = useForm({resolver: zodResolver(registerSchema)});
    const password = watch("password", ""); 


    const { isAuthenticated, isVerified } = useAuth();
    
    const [registerUser, { isLoading, error }] = useRegisterMutation();

    if (registrationSuccess && !isVerified) {
        return <EmailVerificationStatus />;
    }

    if (isAuthenticated && isVerified) {
        return <Navigate to="/dashboard" replace />;
    }

    

    const onSubmit = async (data) => {
        try {
            await registerUser({ name: data.name, email: data.email, password: data.password }).unwrap();
            console.log('Registration successful! Displaying verification status...');
            setRegistrationSuccess(true);
        } catch (err) {
            console.error('Registration Failed:', err);
        }
    };

    const registerError = error?.data?.message || null;

    return (
        <AuthCard 
            title="Create your account"
            subtitle="and start managing your tasks with AI"
            footer={
                <>
                    Already have an account?&nbsp;
                    <Link to="/login" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition">
                        Sign In
                    </Link>
                </>
            }
        >
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                 <Input 
                    label="Full Name" 
                    type="text" 
                    placeholder="Enter your name"
                    {...register("name", { 
                        required: "Please fill out this field."
                    })}
                    error={errors.name?.message} 
                />
                
                <Input 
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

                <PasswordField 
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
                
                 <PasswordField 
                    label="Confirm Password" 
                    placeholder="Repeat password"
                    {...register("confirmPassword", {
                        required: "Please fill out this field.",
                        validate: (value) => 
                            value === password || "Passwords do not match."
                    })}
                    error={errors.confirmPassword?.message}
                />

                <Button type="submit" loading={isLoading}>
                    Sign Up
                </Button>
            </form>
        </AuthCard>
    );
};

export default RegisterPage;

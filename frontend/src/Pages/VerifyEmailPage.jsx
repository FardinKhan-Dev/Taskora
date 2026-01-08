import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { AuthCard } from '../components/ui/reusableComponents/index.js';
import { useVerifyEmailQuery } from '../features/auth/authApi'; 
import { useAuth } from '../hooks/useAuth';

const VerifyEmailPage = () => {
    const { token } = useParams();
    const { data, isLoading, isError } = useVerifyEmailQuery(token); 

    const { isAuthenticated, isVerified } = useAuth();
    
    if (isAuthenticated && isVerified) {
        return <Navigate to="/dashboard" replace />;
    }

    let title, content, icon;

    if (isLoading) {
        title = "Verifying Email...";
        icon = <Loader2 className="w-10 h-10 animate-spin text-blue-500" />;
        content = "Please wait while we confirm your email address.";
    } else if (isError) {
        title = "Verification Failed";
        icon = <XCircle className="w-10 h-10 text-red-500" />;
        content = data?.message || "The verification link is invalid or has expired.";
    } else if (data?.success) {
        title = "Success!";
        icon = <CheckCircle className="w-10 h-10 text-green-500" />;
        content = "Your email has been successfully verified. Wait for automatically log in.";
    } else {
         title = "Invalid Link";
         icon = <XCircle className="w-10 h-10 text-red-500" />;
         content = "The verification link is missing or malformed.";
    }


    return (
        <AuthCard 
            title={title}
            footer={
                <Link to="/login" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition">
                    Go to Login
                </Link>
            }
        >
            <div className="flex flex-col items-center justify-center space-y-4 p-6 text-center">
                {icon}
                <p className="text-gray-700 dark:text-gray-300">{content}</p>
            </div>
        </AuthCard>
    );
};

export default VerifyEmailPage;
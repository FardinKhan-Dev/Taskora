import React from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { AuthCard } from '@/components/ui/reusableComponents';
import { useVerifyEmailQuery } from '@/features/auth/authApi'; 
import { useAuth } from '@/hooks/useAuth';
import PageMeta from '@/components/common/PageMeta';

const VerifyEmailPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const { data, isLoading, isError } = useVerifyEmailQuery(token!); 

  const { isAuthenticated, isVerified } = useAuth();
  
  if (isAuthenticated && isVerified) {
    return <Navigate to="/dashboard" replace />;
  }

  let title, content, icon;

  if (isLoading) {
    title = "Verifying Email...";
    icon = <Loader2 className="w-12 h-12 animate-spin text-brand-500" />;
    content = "Please wait while we confirm your email address.";
  } else if (isError) {
    title = "Verification Failed";
    icon = <XCircle className="w-12 h-12 text-red-500" />;
    content = (data as any)?.message || "The verification link is invalid or has expired.";
  } else if ((data as any)?.success) {
    title = "Success!";
    icon = <CheckCircle className="w-12 h-12 text-green-500" />;
    content = "Your email has been successfully verified. Please wait to be automatically logged in.";
  } else {
    title = "Invalid Link";
    icon = <XCircle className="w-12 h-12 text-red-500" />;
    content = "The verification link is missing or malformed.";
  }

  return (
    <>
      <PageMeta title={`${title} | Task Management`} description="Verify your email address" />
      <AuthCard 
        title={title}
        subtitle=""
        footer={
          <Link to="/login" className="text-white hover:text-white/80 font-bold transition-all underline decoration-white/30 hover:decoration-white">
            Go to Login
          </Link>
        }
      >
        <div className="flex flex-col items-center justify-center space-y-5 p-8 text-center bg-white/5 rounded-2xl border border-white/10">
          <div className="p-4 bg-white/10 rounded-full shadow-sm">
            {icon}
          </div>
          <p className="text-white/80 font-medium leading-relaxed">{content}</p>
        </div>
      </AuthCard>
    </>
  );
};

export default VerifyEmailPage;

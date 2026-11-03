import { useAppSelector } from '@/hooks/useAppStore';
import { selectCurrentUser } from '@/features/auth/authSlice';

export const useAuth = () => {
  const user = useAppSelector(selectCurrentUser);
  const isAuthenticated = !!user;
  const isVerified = user?.isVerified ?? false;

  return {
    isAuthenticated,
    isVerified,
    user,
  };
};

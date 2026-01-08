import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice';

export const useAuth = () => {
    const user = useSelector(selectCurrentUser);
    const isAuthenticated = !!user;

    const isVerified = user?.isVerified;

    return {
        isAuthenticated,
        isVerified,
        user
    };
};
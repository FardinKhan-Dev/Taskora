import { api } from '@/services/api';
import { setCredentials, logout } from '@/features/auth/authSlice';
import type { User, LoginFormValues } from '@/types';

const AUTH_TAG = 'Auth' as const;
const USER_PROFILE_TAG = 'UserProfile' as const;

interface AuthResponse {
  data: {
    user: User;
    remember: boolean;
  };
}

interface ChangePasswordArgs {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface ResetPasswordArgs {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({

    register: builder.mutation<unknown, Omit<LoginFormValues, 'remember'> & { name: string }>({
      query: (userData) => ({
        url: '/auth/register',
        method: 'POST',
        body: userData,
      }),
    }),

    login: builder.mutation<AuthResponse, LoginFormValues>({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: {
          email: credentials.email,
          password: credentials.password,
          remember: credentials.remember,
        },
      }),
      async onQueryStarted(_credentials, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            setCredentials({
              user: data.data.user,
              remember: data.data.remember,
            }),
          );
        } catch (error) {
          console.error('Login API failed', error);
        }
      },
    }),

    logout: builder.mutation<unknown, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(logout());
        } catch (error) {
          console.error('Logout API failed, clearing local state...', error);
        } finally {
          dispatch(logout());
        }
      },
    }),

    refreshToken: builder.mutation<unknown, void>({
      query: () => ({
        url: '/auth/refresh',
        method: 'POST',
      }),
    }),

    sendVerificationEmail: builder.mutation<unknown, void>({
      query: () => ({
        url: '/auth/sendVerification',
        method: 'POST',
      }),
    }),

    verifyEmail: builder.query<unknown, string>({
      query: (token) => `/auth/verifyEmail/${token}`,
    }),

    changePassword: builder.mutation<unknown, ChangePasswordArgs>({
      query: ({ currentPassword, newPassword, confirmPassword }) => ({
        url: '/auth/changePassword',
        method: 'PATCH',
        body: { currentPassword, newPassword, confirmPassword },
      }),
      invalidatesTags: [USER_PROFILE_TAG],
    }),

    forgotPassword: builder.mutation<unknown, string>({
      query: (email) => ({
        url: '/auth/forgotPassword',
        method: 'POST',
        body: { email },
      }),
    }),

    resetPassword: builder.mutation<unknown, ResetPasswordArgs>({
      query: ({ token, newPassword, confirmPassword }) => ({
        url: `/auth/resetPassword/${token}`,
        method: 'PATCH',
        body: { newPassword, confirmPassword },
      }),
    }),
  }),
});

// Suppress unused variable warning for AUTH_TAG — it's a tag reference for future use
void AUTH_TAG;

export const {
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useRefreshTokenMutation,
  useSendVerificationEmailMutation,
  useVerifyEmailQuery,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useChangePasswordMutation,
} = authApi;

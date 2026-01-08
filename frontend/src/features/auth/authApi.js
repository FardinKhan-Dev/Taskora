import { api } from '../../services/api';
import { setCredentials, logout } from './authSlice.js';

const AUTH_TAG = 'Auth';
const USER_PROFILE_TAG = 'UserProfile';

export const authApi = api.injectEndpoints({
    endpoints: (builder) => ({

        register: builder.mutation({
            query: (userData) => ({
                url: '/auth/register',
                method: 'POST',
                body: userData,
            }),
        }),

        login: builder.mutation({
            query: (credentials) => ({
                url: '/auth/login',
                method: 'POST',
                body: {
                    email: credentials.email,
                    password: credentials.password,
                    remember: credentials.remember
                },
            }),
            async onQueryStarted(credentials, { dispatch, queryFulfilled }) {

                try {
                    const { data } = await queryFulfilled;

                    dispatch(setCredentials({
                        user: data.data.user,
                        remember: data.data.remember,
                    }));
                } catch (error) {
                    console.error("Login API failed", error);
                }
            },
        }),


        logout: builder.mutation({
            query: () => ({
                url: '/auth/logout',
                method: 'POST',
            }),
            async onQueryStarted(arg, { dispatch, queryFulfilled }) {
                try {
                    await queryFulfilled;
                    dispatch(logout());
                } catch (error) {
                    console.error("Logout API failed, clearing local state...", error);
                } finally {
                    dispatch(logout());
                }
            }
        }),

        refreshToken: builder.mutation({
            query: () => ({
                url: '/auth/refresh',
                method: 'POST',
            }),
        }),

        sendVerificationEmail: builder.mutation({
            query: () => ({
                url: '/auth/sendVerification',
                method: 'POST',
            }),
        }),

        verifyEmail: builder.query({
            query: (token) => `/auth/verifyEmail/${token}`,
        }),

        changePassword: builder.mutation({
            query: ({ currentPassword, newPassword, confirmPassword }) => ({
                url: '/auth/changePassword',
                method: 'PATCH',
                body: { currentPassword, newPassword, confirmPassword },
            }),
            invalidatesTags: [USER_PROFILE_TAG],
        }),

        forgotPassword: builder.mutation({
            query: (email) => ({
                url: '/auth/forgotPassword',
                method: 'POST',
                body: { email },
            }),
        }),

        resetPassword: builder.mutation({
            query: ({ token, newPassword, confirmPassword }) => ({
                url: `/auth/resetPassword/${token}`,
                method: 'PATCH',
                body: { newPassword, confirmPassword },
            }),
        }),
    }),
});


export const {
    useRegisterMutation,
    useLoginMutation,
    useLogoutMutation,
    useRefreshTokenMutation,
    useSendVerificationEmailMutation,
    useVerifyEmailQuery,
    useForgotPasswordMutation,
    useResetPasswordMutation,
    useChangePasswordMutation
} = authApi;